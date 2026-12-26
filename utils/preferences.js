export const optionsKey = "teamup:options";
export const colors = [
  "#00845D",
  "#3164CA",
  "#BB3B4A",
  "#973BC1",
  "#B05913",
  "#13677A",
  "#263238",
  "#F6F9F8",
];
export const sharing = {
  format: "Image",
  quality: "High",
  names: true,
  numbers: true,
  formation: true,
  date: true,
  venue: false,
  opponent: true,
  watermark: true,
};
export const defaults = {
  favorites: [],
  startup: "Last used",
  reduce: false,
  matchGameAccent: true,
  bySport: {},
  sharing,
};
export function gamePrefs(options, meta) {
  return {
    count: 2,
    mode: "Balanced",
    formation: meta.formations[0].name,
    home: colors[0],
    away: colors[1],
    marker: "Circle",
    numbers: true,
    ...options.bySport[meta.name],
  };
}
export const teamColor = (style, i) =>
  [style.home, style.away, ...colors.slice(2)][i % 6];
export function validateOptions(o, sports) {
  const names = sports.map((s) => s.name);
  const matches = (obj, shape) =>
    obj && Object.keys(shape).every((k) => typeof obj[k] === typeof shape[k]);
  if (
    !matches({matchGameAccent:true,...o}, defaults) ||
    (o.accent !== undefined &&
      !["Emerald", "Ocean", "Violet"].includes(o.accent)) ||
    (o.sharing?.poster !== undefined &&
      !["Stadium", "Midnight", "Plum"].includes(o.sharing.poster)) ||
    (o.sharing?.layout !== undefined &&
      !["Story", "Compact"].includes(o.sharing.layout)) ||
    !Array.isArray(o.favorites) ||
    !o.favorites.every((n) => names.includes(n)) ||
    !["Last used", ...names].includes(o.startup) ||
    !matches(o.sharing, sharing) ||
    !["Image", "PDF", "Text"].includes(o.sharing.format) ||
    !["High", "Standard"].includes(o.sharing.quality) ||
    !o.bySport ||
    Array.isArray(o.bySport)
  )
    return false;
  return Object.entries(o.bySport).every(([name, v]) => {
    const s = sports.find((x) => x.name === name);
    return (
      s &&
      matches(v, gamePrefs(defaults, s)) &&
      [2, 3, 4, 5, 6].includes(v.count) &&
      ["Balanced", "Random", "Manual"].includes(v.mode) &&
      s.formations.some((f) => f.name === v.formation) &&
      colors.includes(v.home) &&
      colors.includes(v.away) &&
      ["Circle", "Square", "Diamond"].includes(v.marker)
    );
  });
}
