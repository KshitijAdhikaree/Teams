// The sport card and the rest of the interface share one source of color.
export const sportFinishes = {
  Football: ["#FFFFFF", "#58636E", "#101720"],
  Futsal: ["#B9FBFF", "#087CA1", "#002C51"],
  Cricket: ["#FFE7CD", "#B32532", "#4A0814"],
  Basketball: ["#FFE1AD", "#C65715", "#51200B"],
  Volleyball: ["#FFE35A", "#175DBE", "#082759"],
  Badminton: ["#F7FFF6", "#137D70", "#06382F"],
  Rugby: ["#FFE2BE", "#985334", "#411F17"],
  Hockey: ["#FFF1CA", "#176AA2", "#082A46"],
  Handball: ["#FFEC9F", "#AD344E", "#411B48"],
  Baseball: ["#FFF7E6", "#A6293B", "#12223F"],
};

function mix(from, to, amount) {
  const channel = (hex, i) => parseInt(hex.slice(i, i + 2), 16);
  return "#" + [1, 3, 5].map((i) =>
    Math.round(channel(from, i) * (1 - amount) + channel(to, i) * amount)
      .toString(16).padStart(2, "0"),
  ).join("");
}

export const glassFinish = ["#ECFCFF", "#7696A9", "#20374AD9"];

export function sportTheme(sport, dark, matchGame = true) {
  if (!matchGame) {
    return {
      accent: glassFinish,
      primary: dark ? "#45677D" : "#385A71",
      wordmark: dark ? ["#EEFCFF","#94BFD6","#1D394D"] : ["#537C95","#253F54","#162C3C"],
      green: dark ? "#C5E9FB" : "#254D65",
      tint: dark ? "#273D4B" : "#DCEBF3",
      bg: dark ? "#0E1720" : "#EDF4F8",
      card: dark ? "#192632" : "#FBFDFF",
      ink: dark ? "#F5FAFF" : "#132A3A",
      muted: dark ? "#ADC1CF" : "#495F70",
      line: dark ? "#394E5C" : "#CBDBE5",
    };
  }
  const accent = sportFinishes[sport] || sportFinishes.Football;
  const [highlight, mid, base] = accent;
  // Keep white button labels legible even on the brightest ball colors.
  const primary = mix(mid, base, 0.22);
  return {
    accent,
    primary,
    wordmark: dark
      ? [mix(mid, highlight, 0.85), mix(mid, highlight, 0.46), base]
      : [mid, primary, base],
    green: dark ? mix(mid, highlight, 0.72) : mix(mid, base, 0.36),
    tint: dark ? mix("#11171D", mid, 0.32) : mix("#FFFFFF", mid, 0.13),
  };
}
