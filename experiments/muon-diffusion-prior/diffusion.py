"""A small denoising diffusion model on the 24 x 64 grid of tunnel cells, and its samplers."""
import math, os
import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F

import common as C

STEPS = 200
HERE = os.path.dirname(os.path.abspath(__file__))


def schedule():
    s = 0.008
    t = torch.linspace(0, 1, STEPS + 1)
    bar = torch.cos((t + s) / (1 + s) * math.pi / 2) ** 2
    bar = bar / bar[0]
    beta = (1 - bar[1:] / bar[:-1]).clamp(max=0.999)
    return beta, torch.cumprod(1 - beta, 0)


BETA, BAR = schedule()


class Wrap(nn.Module):
    """A 3 x 3 convolution that wraps around the pyramid and pads with zeros above and below."""

    def __init__(self, a, b):
        super().__init__()
        self.conv = nn.Conv2d(a, b, 3)

    def forward(self, x):
        return self.conv(F.pad(F.pad(x, (1, 1, 0, 0), mode="circular"), (0, 0, 1, 1)))


class Block(nn.Module):
    def __init__(self, a, b, emb):
        super().__init__()
        self.one, self.two, self.time = Wrap(a, b), Wrap(b, b), nn.Linear(emb, b)
        self.na, self.nb = nn.GroupNorm(8, b), nn.GroupNorm(8, b)
        self.skip = nn.Conv2d(a, b, 1) if a != b else nn.Identity()

    def forward(self, x, e):
        h = F.silu(self.na(self.one(x))) + self.time(e)[:, :, None, None]
        return F.silu(self.nb(self.two(h))) + self.skip(x)


class Net(nn.Module):
    """Predicts the noise in a noisy grid. Two scales, 24 and 48 channels."""

    def __init__(self, width=24, emb=64):
        super().__init__()
        self.emb = emb
        self.time = nn.Sequential(nn.Linear(emb, emb), nn.SiLU(), nn.Linear(emb, emb))
        self.rows = nn.Parameter(torch.zeros(1, 8, C.ROWS, 1))
        self.a, self.b = Block(1 + 8, width, emb), Block(width, width, emb)
        self.c, self.d = Block(width, 2 * width, emb), Block(2 * width, 2 * width, emb)
        self.e, self.f = Block(3 * width, width, emb), Block(width, width, emb)
        self.out = nn.Conv2d(width, 1, 1)

    def forward(self, x, t):
        freq = torch.exp(-math.log(10000) * torch.arange(self.emb // 2) / (self.emb // 2))
        arg = t[:, None].float() * freq[None]
        e = self.time(torch.cat([arg.sin(), arg.cos()], 1))
        h = torch.cat([x, self.rows.expand(x.shape[0], -1, -1, x.shape[3])], 1)
        h1 = self.b(self.a(h, e), e)
        h2 = self.d(self.c(F.avg_pool2d(h1, 2), e), e)
        up = F.interpolate(h2, scale_factor=2, mode="nearest")
        return self.out(self.f(self.e(torch.cat([up, h1], 1), e), e))


def load():
    net = Net()
    net.load_state_dict(torch.load(os.path.join(HERE, "model.pt")))
    return net.eval()


def sample(net, count, seed, a=None, w=None, y=None, step=0.0):
    """Draws grids. With an image y, each reverse step is pulled toward agreement with it (Chung et al. 2022).

    a: cells x bins templates, w: weights of the bins, y: one image for each grid, samples x bins. Returns values in 0 to 1.
    """
    gen = torch.Generator().manual_seed(seed)
    x = torch.randn(count, 1, C.ROWS, C.COLS, generator=gen)
    for i in reversed(range(STEPS)):
        t = torch.full((count,), i)
        bar, beta = BAR[i], BETA[i]
        prev = BAR[i - 1] if i else torch.tensor(1.0)
        if y is None:
            with torch.no_grad():
                eps = net(x, t)
            pull = 0
        else:
            x = x.detach().requires_grad_(True)
            eps = net(x, t)
            clean = ((x - (1 - bar).sqrt() * eps) / bar.sqrt()).clamp(-1, 1)
            miss = y - ((clean.reshape(count, -1) + 1) / 2) @ a
            norm = (miss**2 * w[None]).sum(1).sqrt()
            pull = step * torch.autograd.grad(norm.sum(), x)[0]
            x, eps = x.detach(), eps.detach()
        clean = ((x - (1 - bar).sqrt() * eps) / bar.sqrt()).clamp(-1, 1)
        mean = (prev.sqrt() * beta / (1 - bar)) * clean + ((1 - beta).sqrt() * (1 - prev) / (1 - bar)) * x
        noise = torch.randn(x.shape, generator=gen) if i else 0
        x = mean + (beta * (1 - prev) / (1 - bar)).sqrt() * noise - pull
    return ((x.detach().clamp(-1, 1) + 1) / 2).reshape(count, C.ROWS, C.COLS).numpy()
