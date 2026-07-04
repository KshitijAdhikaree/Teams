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


export const SPORTS = [
  {
    name: "Football",
    icon: "soccer",
    accent: "#42d392",
    rosterSize: 11,
    positions: ["Goalkeeper", "Defender", "Midfielder", "Forward"],
    formations: [
      { name: "4-4-2", slots: makeRows([1, 4, 4, 2]) },
      { name: "4-3-3", slots: makeRows([1, 4, 3, 3]) },
      { name: "3-5-2", slots: makeRows([1, 3, 5, 2]) },
    ],
  },
  {
    name: "Futsal",
    icon: "soccer-field",
    accent: "#35c2ff",
    rosterSize: 5,
    positions: ["Goalkeeper", "Defender", "Winger", "Pivot"],
    formations: [
      { name: "2-2", slots: makeRows([1, 2, 2]) },
      { name: "1-2-1", slots: makeRows([1, 1, 2, 1]) },
      { name: "3-1", slots: makeRows([1, 3, 1]) },
    ],
  },
  {
    name: "Cricket",
    icon: "cricket",
    accent: "#f9c74f",
    rosterSize: 11,
    positions: ["Batter", "Bowler", "All-rounder", "Wicketkeeper"],
    formations: [
      { name: "Balanced XI", slots: makeRows([3, 2, 1, 2, 3]) },
      { name: "Attack Field", slots: makeRows([2, 3, 1, 3, 2]) },
    ],
  },
  {
    name: "Basketball",
    icon: "basketball",
    accent: "#ff9f1c",
    rosterSize: 5,
    positions: ["Point Guard", "Shooting Guard", "Small Forward", "Power Forward", "Center"],
    formations: [
      { name: "2-3", slots: makeRows([2, 3]) },
      { name: "3-2", slots: makeRows([3, 2]) },
      { name: "1-2-2", slots: makeRows([1, 2, 2]) },
    ],
  },
  {
    name: "Volleyball",
    icon: "volleyball",
    accent: "#b8f35c",
    rosterSize: 6,
    positions: ["Setter", "Outside", "Middle", "Opposite", "Libero"],
    formations: [
      { name: "Rotation 6", slots: makeRows([3, 3]) },
      { name: "Serve Receive", slots: makeRows([2, 4]) },
    ],
  },
  {
    name: "Badminton",
    icon: "badminton",
    accent: "#c77dff",
    rosterSize: 2,
    positions: ["Singles", "Front Court", "Back Court"],
    formations: [
      { name: "Singles", slots: makeRows([1]) },
      { name: "Doubles", slots: makeRows([1, 1]) },
    ],
  },
  {
    name: "Rugby",
    icon: "rugby",
    accent: "#ff6b6b",
    rosterSize: 15,
    positions: ["Prop", "Hooker", "Lock", "Flanker", "Halfback", "Back"],
    formations: [
      { name: "15s", slots: makeRows([3, 2, 3, 2, 5]) },
      { name: "7s", slots: makeRows([3, 4]) },
    ],
  },
  {
    name: "Hockey",
    icon: "hockey-puck",
    accent: "#5eead4",
    rosterSize: 11,
    positions: ["Goalkeeper", "Defender", "Midfielder", "Forward"],
    formations: [
      { name: "4-3-3", slots: makeRows([1, 4, 3, 3]) },
      { name: "3-4-3", slots: makeRows([1, 3, 4, 3]) },
    ],
  },
  {
    name: "Handball",
    icon: "handball",
    accent: "#f472b6",
    rosterSize: 7,
    positions: ["Goalkeeper", "Wing", "Back", "Center", "Pivot"],
    formations: [
      { name: "6-0", slots: makeRows([1, 6]) },
      { name: "5-1", slots: makeRows([1, 5, 1]) },
    ],
  },
  {
    name: "Baseball",
    icon: "baseball",
    accent: "#fb7185",
    rosterSize: 9,
    positions: ["Pitcher", "Catcher", "Infield", "Outfield"],
    formations: [
      { name: "Diamond 9", slots: makeRows([1, 4, 3, 1]) },
      { name: "Outfield Shift", slots: makeRows([1, 3, 4, 1]) },
    ],
  },
];

export const getSportMeta = (sportName) =>
  SPORTS.find((sport) => sport.name === sportName) || SPORTS[0];

export const getFormation = (sportName, formationName) => {
  const sport = getSportMeta(sportName);
  return (
    sport.formations.find((formation) => formation.name === formationName) ||
    sport.formations[0]
  );
};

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
