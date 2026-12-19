// Metres, [south, east, above pavement]. Provisional manual transcription of Petrie VIII, NE corner, inches.
export const levels = [
  0, 58.6, 107.7, 155.9, 199.9, 240.1, 278.1, 317.3, 355.1, 391.5, 427.5, 461.2,
  490.9, 520.7, 550.1, 579.4, 608.3, 636.3, 667.4, 705.5, 729, 752.8, 787.3,
  820.3, 852.7, 885, 915.8, 945.5, 974.7, 1002.8, 1031, 1058.8, 1085.1, 1111.4,
  1137.6, 1187.4, 1229.5, 1266.7, 1303, 1336.9, 1368.8, 1399.7, 1427.7, 1461,
  1502.1, 1540, 1567.3, 1602.9, 1638.4, 1669.6, 1697, 1724.2, 1750.5, 1776.1,
  1801.8, 1827.1, 1851.9, 1874.4, 1903, 1931.7, 1959.8, 1986, 2010.4, 2036.4,
  2062, 2088.2, 2111.9, 2146.9, 2177.5, 2209.9, 2237.7, 2266.5, 2292.3, 2317.8,
  2348.6, 2377, 2400.6, 2426.1, 2449.8, 2472.9, 2497, 2520.2, 2543.5, 2566.1,
  2593.9, 2616.8, 2643.1, 2665, 2688.1, 2710.5, 2749.3, 2783.6, 2816.7, 2846.1,
  2872.2, 2897.8, 2920.8, 2946.8, 2984.3, 3022.6, 3058.2, 3091.7, 3119.1,
  3148.4, 3174.7, 3201.5, 3226.1, 3250.9, 3280.2, 3306.8, 3330, 3352.9, 3377,
  3400.2, 3423.2, 3445.3, 3472.4, 3494.8, 3530.4, 3562.2, 3592, 3621.1, 3647.1,
  3673.5, 3697.8, 3721.6, 3745.6, 3768.2, 3791, 3813.1, 3839.7, 3864.6, 3887.8,
  3909.3, 3932.1, 3955.3, 3977, 3997.3, 4025, 4050.5, 4072.2, 4093.2, 4116.3,
  4137.2, 4168.3, 4192.5, 4216.4, 4238.5, 4260.4, 4282.1, 4308.7, 4333.1,
  4356.1, 4378.3, 4400.1, 4420.6, 4441.9, 4462.1, 4484.7, 4505, 4528.8, 4547.5,
  4571.3, 4593.4, 4619.2, 4640.6, 4661.8, 4682.4, 4702.4, 4722.9, 4743.7,
  4763.4, 4784.6, 4805.4, 4825.1, 4845.7, 4865.9, 4886.2, 4906.3, 4926.9,
  4953.4, 4978.1, 5001.4, 5023.9, 5046.1, 5066.8, 5087.9, 5107.6, 5128.5, 5149,
  5169.4, 5190.6, 5210.7, 5231.3, 5252, 5271.8, 5295.7, 5319.2, 5341.3, 5362.9,
  5385.7, 5407.9, 5430.4, 5451.8,
].map((x) => x * 0.0254);
export const H = 146.6,
  R = 115.15,
  topIndex = levels.length,
  full = (4 * R * R * H) / 3;
export const at = (i) => (i === topIndex ? H : levels[i]);
export const radius = (z) => R * (1 - z / H);
export const below = (z) => full * (1 - (1 - z / H) ** 3);
export const inch = (x) => x * 0.0254;
export const profile = {
  height: 12.5,
  width: 80,
  ratio: 45,
  south: 0,
  east: 0,
};
// A rectangular frustum offset from centre. Both end squares must fit before volume can be interpreted.
export function hill(p) {
  const a = (R * p.width) / 100,
    b = (a * p.ratio) / 100,
    h = p.height,
    offset = Math.max(Math.abs(p.east), Math.abs(p.south));
  const fits = a + offset <= R && b + offset <= radius(h);
  const volume = (h * 4 * (a * a + a * b + b * b)) / 3;
  function contains(s, e, z) {
    return (
      h > 0 &&
      z >= 0 &&
      z <= h &&
      Math.max(Math.abs(s - p.south), Math.abs(e - p.east)) <=
        a + ((b - a) * z) / h
    );
  }
  function volumeTo(z) {
    if (!h) return 0;
    const k = Math.min(z, h),
      r = a + ((b - a) * k) / h;
    return (4 * k * (a * a + a * r + r * r)) / 3;
  }
  return { a, b, h, fits, volume, contains, volumeTo };
}
export const widths = [
  [22.4, 17.8],
  [45.5, 45.8],
  [52.5, 53],
  [49.1, 51],
  [53.9, 55.4],
  [44.8, 45.8],
  [58.1, 59.3],
  [62.7, 60.8],
  [23.3, 23.4],
];
export const beams = widths.map(([n, s], i) => ({
  id: "beam" + (i + 1),
  n: inch(n),
  s: inch(s),
  mean: inch((n + s) / 2),
}));
export const sources = {
  upuaut: [
    "Gantenbrink · Findings",
    "https://web.archive.org/web/20100221010849/http://www.cheops.org/startpage/thefindings/thefindings.htm",
  ],
  upper: [
    "Petrie · VI §33",
    "https://www.ronaldbirdsall.com/gizeh/petrie/c6.html",
  ],
  kingShafts: [
    "Maragioglio & Rinaldi · upper outlets",
    "https://d1g9lvwdq3dcse.cloudfront.net/images/MFA-images/Giza/GizaImage/full/library/maragioglio_piramidi.pdf#page=51",
  ],
  queenShafts: [
    "Maragioglio & Rinaldi · wall closure",
    "https://d1g9lvwdq3dcse.cloudfront.net/images/MFA-images/Giza/GizaImage/full/library/maragioglio_piramidi.pdf#page=43",
  ],
  rover: [
    "2002 robot · northern block",
    "https://web.archive.org/web/20080727013900/http://news.nationalgeographic.com/news/2002/09/0923_020923_egypt.html",
  ],
  djedi: ["Djedi · southern camera", "https://doi.org/10.1002/rob.21451"],
  plate6: [
    "Maragioglio & Rinaldi · Plate 6",
    "https://d1g9lvwdq3dcse.cloudfront.net/images/MFA-images/Giza/GizaImage/full/library/maragioglio_piramidi_4tav.pdf#page=7",
  ],
  part4: [
    "Part IV · Observation 20",
    "https://d1g9lvwdq3dcse.cloudfront.net/images/MFA-images/Giza/GizaImage/full/library/maragioglio_piramidi.pdf#page=123",
  ],
  harvard: [
    "Harvard · Khufu tour",
    "https://giza.fas.harvard.edu/giza3d/?itemID=bwZfJsv1_",
  ],
  survey: [
    "Petrie · VII §§35–64",
    "https://www.ronaldbirdsall.com/gizeh/petrie/c7.html",
  ],
  courses: [
    "Petrie · Plate VIII",
    "https://www.ronaldbirdsall.com/gizeh/petrie/photo/plate8.html",
  ],
  base: ["Petrie · VI", "https://www.ronaldbirdsall.com/gizeh/petrie/c6.html"],
  rock: [
    "Raynaud et al. · pp. 18–20",
    "https://hal.science/hal-00319586/document",
  ],
  nfc: [
    "Procureur et al. · 2023",
    "https://doi.org/10.1038/s41467-023-36351-0",
  ],
  void: ["Morishima et al. · 2017", "https://doi.org/10.1038/nature24647"],
  site: [
    "AERA · Quarry & plateau map",
    "https://aeraweb.org/great-pyramid-quarry/",
  ],
  river: ["Sheisha et al. · 2022", "https://doi.org/10.1073/pnas.2202530119"],
};
export const checks = [
  ["North exposure", -112.3, 106, 3.5, "rock"],
  ["South exposure", 112.6, -85, 3, "rock"],
  ["East exposure", -105, 112.5, 2, "rock"],
  ["Queen’s chamber footing", -2.59, 7.82, 21.19, "built"],
  ["King’s chamber floor", 8.4, 7.23, 43, "built"],
  ["Upper gallery floor", 1.57, 7.22, 42.9, "built"],
];
export function conflicts(p) {
  const g = hill(p);
  return checks.map(([name, s, e, z, kind]) => ({
    name,
    s,
    e,
    z,
    kind,
    conflict: g.contains(s, e, z) !== (kind === "rock"),
  }));
}
