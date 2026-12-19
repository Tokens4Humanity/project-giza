// End slope in local coordinates: uphill extension per metre normal to the bed.
export function seat(sample, section, vertical) {
  const { run, rise, length, m3 } = sample;
  const {
    outer_width: W,
    cover_depth: C,
    opening: [w, h],
  } = section;
  const slope = rise / run,
    shear = vertical ? slope : 0;
  const extension = shear * C,
    stretch = (length + extension) / length;
  const volumes = [...m3];
  volumes[2] += (shear * (W * C * C - w * h * h)) / 2;
  volumes[3] *= stretch ** 2;
  return { shear, extension, stretch, volumes, clearance: C * (slope - shear) };
}
