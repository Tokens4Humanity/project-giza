"""Train the diffusion model on fresh random interiors: 6,000 steps of 32. About 40 minutes on a CPU."""
import os, sys, time
import numpy as np
import torch

import common as C
import diffusion as D

ROUNDS = int(sys.argv[1]) if len(sys.argv) > 1 else 6000
torch.manual_seed(0)
rng = np.random.default_rng(0)
net = D.Net()
opt = torch.optim.AdamW(net.parameters(), 2e-3, weight_decay=0)
sched = torch.optim.lr_scheduler.OneCycleLR(opt, 2e-3, total_steps=ROUNDS, pct_start=0.05)
ema = [p.detach().clone() for p in net.parameters()]
start, run = time.time(), 0.0
for it in range(ROUNDS):
    x = torch.tensor(np.stack([C.interior(rng) for _ in range(32)]))[:, None] * 2 - 1
    t = torch.randint(0, D.STEPS, (32,))
    noise = torch.randn_like(x)
    bar = D.BAR[t][:, None, None, None]
    loss = ((net(bar.sqrt() * x + (1 - bar).sqrt() * noise, t) - noise) ** 2).mean()
    opt.zero_grad(); loss.backward(); torch.nn.utils.clip_grad_norm_(net.parameters(), 1.0); opt.step(); sched.step()
    with torch.no_grad():
        for e, p in zip(ema, net.parameters()): e.mul_(0.999).add_(p, alpha=0.001)
    run = loss.item() if it == 0 else 0.99 * run + 0.01 * loss.item()
    if it % 500 == 0 or it == ROUNDS - 1: print(it, "loss %.4f" % run, "minutes %.1f" % ((time.time() - start) / 60), flush=True)
with torch.no_grad():
    for e, p in zip(ema, net.parameters()): p.copy_(e)
torch.save(net.state_dict(), os.path.join(D.HERE, "model.pt"))
