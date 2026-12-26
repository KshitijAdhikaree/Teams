const makeRows = (rows) => {
  const rowCount = rows.length;
  return rows.flatMap((count, rowIndex) => {
    const y = rowCount === 1 ? 0.5 : 0.12 + rowIndex * (0.76 / (rowCount - 1));
    return Array.from({ length: count }, (_, slotIndex) => ({
      x: (slotIndex + 1) / (count + 1),
      y,
    }));
  });
};

// Coordinates use percentages of the same portrait surface as the editor and poster.
function layout(name, points, practice = false) {
  return {
    name,
    practice,
    slots: points.map(([role, x, y]) => ({ role, x: x / 100, y: y / 100 })),
  };
}
const mirror = (points) => [
  ...points,
  ...points.map(([role, x, y]) => [role, 100 - x, 100 - y]),
];
const row = (y, roles, xs) =>
  roles.map((role, i) => [
    role,
    xs ? xs[i] : (100 * (i + 1)) / (roles.length + 1),
    y,
  ]);
const keeper = ["Goalkeeper", 50, 11];
const cricketCore = [
  ["Wicketkeeper", 50, 30],
  ["Bowler", 50, 71],
];
const cricketRing = [
  ["Fielder", 29, 16],
  ["Fielder", 71, 16],
  ["Fielder", 17, 36],
  ["Fielder", 83, 36],
  ["Fielder", 15, 56],
  ["Fielder", 85, 56],
  ["All-rounder", 27, 76],
  ["All-rounder", 73, 76],
  ["Fielder", 50, 89],
];
const diamond = [
  ["Pitcher", 50, 65],
  ["Catcher", 50, 88],
  ["Infield", 79, 63],
  ["Infield", 62, 45],
  ["Infield", 21, 63],
  ["Infield", 38, 45],
];
const outfield = [
  ["Outfield", 23, 24],
  ["Outfield", 50, 15],
  ["Outfield", 77, 24],
];
const frontRow = row(18, ["Prop", "Hooker", "Prop"]);
const locks = row(35, ["Lock", "Lock"]);
const volleyballSix = [
  ...row(17, ["Setter", "Libero", "Outside"]),
  ...row(39, ["Outside", "Middle", "Opposite"]),
];
const guards = ["Point Guard", "Shooting Guard"];
const frontCourt = ["Small Forward", "Center", "Power Forward"];
const handballArc = [
  ["Wing", 10, 16],
  ["Back", 26, 26],
  ["Center", 42, 29],
  ["Pivot", 58, 29],
  ["Back", 74, 26],
  ["Wing", 90, 16],
];

// Limit labels to the space between adjacent markers, including close defensive lines.
export function markerSpan(positions, index) {
  const { x, y } = positions[index];
  let span = 0.2;
  for (const pos of positions) {
    if (pos !== positions[index] && Math.abs(pos.y - y) < 0.16)
      span = Math.min(span, Math.abs(pos.x - x) - 0.006);
  }
  return Math.max(0.14, span);
}

const footballRoles = ["Goalkeeper", "Defender", "Midfielder", "Forward"];
function footballFormation(name) {
  const rows = [1, ...name.split("-").map(Number)];
  const roles = rows.flatMap((count, i) => Array(count).fill(footballRoles[i]));
  return {
    name,
    practice: name === "4-4-3",
    slots: makeRows(rows).map((slot, i) => ({ ...slot, role: roles[i] })),
  };
}
export const SPORTS = [
  {
    name: "Football",
    icon: "soccer",
    accent: "#42d392",
    rosterSize: 11,
    positions: footballRoles,
    formations: ["4-4-2", "4-3-3", "3-5-2", "4-4-3"].map(footballFormation),
  },
  {
    name: "Futsal",
    icon: "soccer-field",
    accent: "#35c2ff",
    rosterSize: 5,
    positions: ["Goalkeeper", "Defender", "Winger", "Pivot"],
    formations: [
      layout("2-2", [
        keeper,
        ...row(39, ["Defender", "Defender"]),
        ...row(73, ["Winger", "Pivot"]),
      ]),
      layout("1-2-1", [
        keeper,
        ["Defender", 50, 32],
        ...row(55, ["Winger", "Winger"], [20, 80]),
        ["Pivot", 50, 82],
      ]),
      layout("3-1", [
        keeper,
        ...row(42, ["Winger", "Defender", "Winger"]),
        ["Pivot", 50, 78],
      ]),
      layout(
        "6 v 6",
        mirror([
          keeper,
          ...row(25, ["Defender", "Defender"], [32, 68]),
          ...row(41, ["Winger", "Pivot", "Winger"], [16, 50, 84]),
        ]),
        true,
      ),
    ],
  },
  {
    name: "Cricket",
    icon: "cricket",
    accent: "#f9c74f",
    rosterSize: 11,
    positions: ["Batter", "Bowler", "All-rounder", "Wicketkeeper", "Fielder"],
    formations: [
      layout("Balanced XI", [...cricketCore, ...cricketRing]),
      layout("Attack Field", [
        ...cricketCore,
        ...row(14, ["Fielder", "Fielder", "Fielder"], [29, 50, 71]),
        ...row(34, ["Fielder", "Fielder"], [25, 75]),
        ...row(54, ["All-rounder", "All-rounder"], [16, 84]),
        ...row(77, ["Fielder", "Fielder"], [26, 74]),
      ]),
      layout(
        "Fielding 12",
        [...cricketCore, ...cricketRing, ["Fielder", 50, 12]],
        true,
      ),
    ],
  },
  {
    name: "Basketball",
    icon: "basketball",
    accent: "#ff9f1c",
    rosterSize: 5,
    positions: [
      "Point Guard",
      "Shooting Guard",
      "Small Forward",
      "Power Forward",
      "Center",
    ],
    formations: [
      layout("2-3", [...row(17, frontCourt, [19, 50, 81]), ...row(39, guards)]),
      layout("3-2", [
        ...row(17, ["Center", "Power Forward"]),
        ...row(39, ["Small Forward", ...guards], [17, 50, 83]),
      ]),
      layout("1-2-2", [
        ...row(14, ["Center", "Power Forward"]),
        ...row(30, ["Small Forward", "Shooting Guard"], [20, 80]),
        ["Point Guard", 50, 45],
      ]),
      layout(
        "6 v 6",
        mirror([
          ...row(16, frontCourt, [19, 50, 81]),
          ...row(
            39,
            ["Shooting Guard", "Point Guard", "Small Forward"],
            [22, 50, 78],
          ),
        ]),
        true,
      ),
    ],
  },
  {
    name: "Volleyball",
    icon: "volleyball",
    accent: "#b8f35c",
    rosterSize: 6,
    positions: ["Setter", "Outside", "Middle", "Opposite", "Libero"],
    formations: [
      layout("Rotation 6", volleyballSix),
      layout("Serve Receive", [
        ...row(17, ["Outside", "Libero", "Outside"], [22, 50, 78]),
        ...row(38, ["Middle", "Opposite", "Setter"], [22, 50, 78]),
      ]),
      layout("6 v 6", mirror(volleyballSix)),
    ],
  },
  {
    name: "Badminton",
    icon: "badminton",
    accent: "#c77dff",
    rosterSize: 2,
    positions: ["Singles", "Front Court", "Back Court"],
    formations: [
      layout("Singles", [["Singles", 50, 26]]),
      layout("Doubles", [
        ["Back Court", 50, 15],
        ["Front Court", 50, 38],
      ]),
      layout(
        "Drill 12",
        mirror([
          ...row(17, Array(3).fill("Back Court")),
          ...row(39, Array(3).fill("Front Court")),
        ]),
        true,
      ),
    ],
  },
  {
    name: "Rugby",
    icon: "rugby",
    accent: "#ff6b6b",
    rosterSize: 15,
    positions: [
      "Prop",
      "Hooker",
      "Lock",
      "Flanker",
      "Number 8",
      "Halfback",
      "Back",
    ],
    formations: [
      layout("15s", [
        ...frontRow,
        ...locks,
        ...row(51, ["Flanker", "Number 8", "Flanker"]),
        ...row(68, ["Halfback", "Halfback"]),
        ...row(85, Array(5).fill("Back"), [12, 31, 50, 69, 88]),
      ]),
      layout("7s", [
        ...frontRow,
        ["Halfback", 32, 48],
        ...row(76, Array(3).fill("Back")),
      ]),
      layout(
        "12s",
        [
          ...frontRow,
          ...locks,
          ...row(52, ["Flanker", "Number 8", "Flanker"]),
          ["Halfback", 35, 68],
          ...row(84, Array(3).fill("Back"), [18, 50, 82]),
        ],
        true,
      ),
    ],
  },
  {
    name: "Hockey",
    icon: "hockey-puck",
    accent: "#5eead4",
    rosterSize: 11,
    positions: footballRoles,
    formations: ["4-3-3", "3-4-3", "4-4-3"].map(footballFormation),
  },
  {
    name: "Handball",
    icon: "handball",
    accent: "#f472b6",
    rosterSize: 7,
    positions: ["Goalkeeper", "Wing", "Back", "Center", "Pivot"],
    formations: [
      layout("6-0", [keeper, ...handballArc]),
      layout("5-1", [
        keeper,
        ["Wing", 13, 16],
        ["Back", 30, 26],
        ["Pivot", 50, 29],
        ["Back", 70, 26],
        ["Wing", 87, 16],
        ["Center", 50, 47],
      ]),
      layout(
        "6 v 6",
        mirror([
          keeper,
          ["Wing", 14, 24],
          ["Wing", 86, 24],
          ...row(40, ["Back", "Center", "Pivot"], [28, 50, 72]),
        ]),
        true,
      ),
    ],
  },
  {
    name: "Baseball",
    icon: "baseball",
    accent: "#fb7185",
    rosterSize: 9,
    positions: ["Pitcher", "Catcher", "Infield", "Outfield"],
    formations: [
      layout("Diamond 9", [...diamond, ...outfield]),
      layout("Outfield Shift", [
        ...diamond,
        ["Outfield", 33, 23],
        ["Outfield", 61, 14],
        ["Outfield", 84, 28],
      ]),
      layout(
        "Fielding 12",
        [
          ...diamond,
          ["Outfield", 22, 21],
          ["Outfield", 41, 15],
          ["Outfield", 59, 15],
          ["Outfield", 78, 21],
          ...row(38, ["Outfield", "Outfield"], [20, 80]),
        ],
        true,
      ),
    ],
  },
];

export const getSportMeta = (sportName) =>
  SPORTS.find((sport) => sport.name === sportName) || SPORTS[0];

// Outfield rows, plus a goalkeeper. Offer only the matching small-sided
// shape alongside the regular presets so the picker stays short.
const smallRows = {
  4: "1-1-1",
  5: "1-2-1",
  6: "2-2-1",
  7: "2-3-1",
  8: "3-3-1",
  9: "3-3-2",
  10: "3-4-2",
};
export function smallFormation(sport, count) {
  if (!["Football", "Hockey"].includes(sport) || !smallRows[count]) return null;
  return footballFormation(smallRows[count]);
}

export const getFormation = (sportName, formationName) => {
  const sport = getSportMeta(sportName);
  return (
    sport.formations.find((formation) => formation.name === formationName) ||
    (Object.values(smallRows).includes(formationName) &&
      ["Football", "Hockey"].includes(sportName) &&
      footballFormation(formationName)) ||
    sport.formations[0]
  );
};

export function startingFormation(sport, preferred, count) {
  const meta = getSportMeta(sport);
  const selected = getFormation(sport, preferred);
  if (count === 12)
    return meta.formations.find((f) => f.slots.length === 12) || selected;
  if (selected.slots.length === 12 && count < 12) return meta.formations[0];
  if (sport === "Badminton" && count === 2)
    return getFormation(sport, "Doubles");
  return selected;
}
export const buildFallbackSlots = (count) => {
  const rows = Math.max(1, Math.ceil(Math.sqrt(count)));
  const cols = Math.max(1, Math.ceil(count / rows));
  return Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / cols);
    const col = index % cols;
    return {
      x: (col + 1) / (cols + 1),
      y: (row + 1) / (rows + 1),
    };
  });
};
