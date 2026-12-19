// §40: distance from gallery doorway, floor level, roof level in inches. Interpolations listed in notes.
export const horizontal = [
  [0, 852.6, null],
  [52, 858.4, null],
  [312, 857.4, 903.8],
  [623, 856.1, 902.3],
  [1000, 856.2, 902.4],
  [1307, 854.6, 901],
  [1307, 834.9, 901],
  [1524.8, 834.4, 901.3],
].map(([d, z, t]) => [
  (d - 1626.8) * 0.0254,
  z * 0.0254,
  t === null ? null : t * 0.0254,
]);
export const routes = {
  entrance: "Original entry",
  descent: "Descending",
  lower: "Lower horizontal",
  sub: "Subterranean",
  blind: "Blind south",
  ascent: "Ascending",
  horizontal: "Horizontal · Queen",
  queen: "Queen’s Chamber",
  gallery: "Grand Gallery",
  ante: "Antechamber",
  king: "King’s Chamber",
  well: "Well & Grotto",
  davison: "Davison access",
  kn: "K · North shaft",
  ks: "K · South shaft",
  qn: "Q · North shaft",
  qs: "Q · South shaft",
  nfc: "North Face Corridor",
};

// Plate 6 reads 5.07 m; the authors round to ~5.10 m in the text.
export const junctionLength = 5.07;
export const splitS = horizontal[0][0] + junctionLength;
const [s1, h1] = horizontal[1],
  [s2, h2, ceiling2] = horizontal[2];
export const splitHeight = h1 + ((h2 - h1) * (splitS - s1)) / (s2 - s1);
export const roofed = [[splitS, splitHeight, ceiling2], ...horizontal.slice(2)];
export const openFloor = [
  ...horizontal.slice(0, 2).map((r) => r.slice(0, 2)),
  [splitS, splitHeight],
];
export const incline = (s) =>
  horizontal[0][1] +
  ((s - horizontal[0][0]) * (42.9 - horizontal[0][1])) /
    (1.57 - horizontal[0][0]);
