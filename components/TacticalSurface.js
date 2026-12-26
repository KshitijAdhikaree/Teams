import React from "react";
import { radii } from "../utils/theme";
import { View, StyleSheet } from "react-native";
const FIELD_LINE = "rgba(255,255,255,0.72)";
const FIELD_LINE_SOFT = "rgba(255,255,255,0.34)";
const getSurfaceType = (sportName) => {
  if (sportName === "Cricket") return "oval";
  if (sportName === "Baseball") return "diamond";
  if (
    ["Basketball", "Volleyball", "Badminton", "Futsal", "Handball"].includes(
      sportName,
    )
  ) {
    return "court";
  }
  return "field";
};

const getSurfaceColor = (sportName) => {
  if (["Basketball", "Volleyball", "Badminton"].includes(sportName))
    return "#244054";
  if (["Futsal", "Handball"].includes(sportName)) return "#234a5a";
  if (sportName === "Baseball") return "#37533a";
  if (sportName === "Cricket") return "#31573a";
  return "#24533a";
};

const TacticalSurface = ({ sportName, accent }) => {
  const surfaceType = getSurfaceType(sportName);

  return (
    <View
      style={[styles.surface, { backgroundColor: getSurfaceColor(sportName) }]}
    >
      {Array.from({ length: 8 }).map((_, index) => (
        <View
          key={`stripe-${index}`}
          pointerEvents="none"
          style={[
            styles.surfaceStripe,
            {
              top: `${index * 12.5}%`,
              backgroundColor:
                index % 2 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.035)",
            },
          ]}
        />
      ))}

      <View pointerEvents="none" style={styles.boundary} />

      {surfaceType === "field" && <FieldMarkings accent={accent} />}
      {surfaceType === "court" && (
        <CourtMarkings accent={accent} sportName={sportName} />
      )}
      {surfaceType === "oval" && <OvalMarkings accent={accent} />}
      {surfaceType === "diamond" && <DiamondMarkings accent={accent} />}
    </View>
  );
};

const FieldMarkings = ({ accent }) => (
  <>
    <View pointerEvents="none" style={styles.midLine} />
    <View
      pointerEvents="none"
      style={[styles.centerCircle, { borderColor: FIELD_LINE }]}
    />
    <View
      pointerEvents="none"
      style={[styles.centerSpot, { backgroundColor: accent }]}
    />
    <View pointerEvents="none" style={styles.topPenaltyBox} />
    <View pointerEvents="none" style={styles.bottomPenaltyBox} />
    <View pointerEvents="none" style={styles.topGoalBox} />
    <View pointerEvents="none" style={styles.bottomGoalBox} />
    <View pointerEvents="none" style={styles.topGoalLine} />
    <View pointerEvents="none" style={styles.bottomGoalLine} />
    {[22, 38, 62, 78].map((top) => (
      <View
        key={`field-zone-${top}`}
        pointerEvents="none"
        style={[styles.softZoneLine, { top: `${top}%` }]}
      />
    ))}
  </>
);

const CourtMarkings = ({ accent, sportName }) => (
  <>
    <View pointerEvents="none" style={styles.midLine} />
    <View
      pointerEvents="none"
      style={[styles.centerCircleCourt, { borderColor: FIELD_LINE }]}
    />
    <View
      pointerEvents="none"
      style={[styles.centerSpot, { backgroundColor: accent }]}
    />
    <View pointerEvents="none" style={styles.courtLeftLine} />
    <View pointerEvents="none" style={styles.courtRightLine} />
    <View pointerEvents="none" style={styles.courtTopLane} />
    <View pointerEvents="none" style={styles.courtBottomLane} />
    <View pointerEvents="none" style={styles.courtTopArc} />
    <View pointerEvents="none" style={styles.courtBottomArc} />
    {sportName !== "Basketball" && (
      <>
        <View
          pointerEvents="none"
          style={[styles.softZoneLine, { top: "26%" }]}
        />
        <View
          pointerEvents="none"
          style={[styles.softZoneLine, { top: "74%" }]}
        />
      </>
    )}
  </>
);

const OvalMarkings = ({ accent }) => (
  <>
    <View pointerEvents="none" style={styles.cricketOval} />
    <View
      pointerEvents="none"
      style={[styles.cricketPitch, { borderColor: accent }]}
    />
    <View pointerEvents="none" style={[styles.cricketCrease, { top: "40%" }]} />
    <View pointerEvents="none" style={[styles.cricketCrease, { top: "60%" }]} />
    <View pointerEvents="none" style={[styles.softZoneLine, { top: "50%" }]} />
  </>
);

const DiamondMarkings = ({ accent }) => (
  <>
    <View
      pointerEvents="none"
      style={[styles.baseballDiamond, { borderColor: FIELD_LINE }]}
    />
    <View pointerEvents="none" style={styles.baseballInfieldArc} />
    <View
      pointerEvents="none"
      style={[styles.basePoint, styles.homeBase, { backgroundColor: accent }]}
    />
    <View pointerEvents="none" style={[styles.basePoint, styles.firstBase]} />
    <View pointerEvents="none" style={[styles.basePoint, styles.secondBase]} />
    <View pointerEvents="none" style={[styles.basePoint, styles.thirdBase]} />
    <View pointerEvents="none" style={[styles.softZoneLine, { top: "58%" }]} />
  </>
);

const styles = StyleSheet.create({
  surface: {
    ...StyleSheet.absoluteFillObject,
    overflow: "hidden",
  },
  surfaceStripe: {
    position: "absolute",
    left: 0,
    right: 0,
    height: "12.5%",
  },
  boundary: {
    position: "absolute",
    left: "6%",
    right: "6%",
    top: "4%",
    bottom: "4%",
    borderWidth: 2,
    borderColor: FIELD_LINE,
    borderRadius: radii.sm,
  },
  midLine: {
    position: "absolute",
    left: "6%",
    right: "6%",
    top: "50%",
    height: 2,
    backgroundColor: FIELD_LINE,
  },
  centerCircle: {
    position: "absolute",
    width: "36%",
    aspectRatio: 1,
    borderRadius: 999,
    borderWidth: 2,
    left: "32%",
    top: "41%",
  },
  centerCircleCourt: {
    position: "absolute",
    width: "28%",
    aspectRatio: 1,
    borderRadius: 999,
    borderWidth: 2,
    left: "36%",
    top: "43%",
  },
  centerSpot: {
    position: "absolute",
    width: 8,
    height: 8,
    borderRadius: 999,
    left: "50%",
    top: "50%",
    marginLeft: -4,
    marginTop: -4,
  },
  topPenaltyBox: {
    position: "absolute",
    left: "20%",
    right: "20%",
    top: "4%",
    height: "18%",
    borderWidth: 2,
    borderTopWidth: 0,
    borderColor: FIELD_LINE,
  },
  bottomPenaltyBox: {
    position: "absolute",
    left: "20%",
    right: "20%",
    bottom: "4%",
    height: "18%",
    borderWidth: 2,
    borderBottomWidth: 0,
    borderColor: FIELD_LINE,
  },
  topGoalBox: {
    position: "absolute",
    left: "34%",
    right: "34%",
    top: "4%",
    height: "8%",
    borderWidth: 2,
    borderTopWidth: 0,
    borderColor: FIELD_LINE,
  },
  bottomGoalBox: {
    position: "absolute",
    left: "34%",
    right: "34%",
    bottom: "4%",
    height: "8%",
    borderWidth: 2,
    borderBottomWidth: 0,
    borderColor: FIELD_LINE,
  },
  topGoalLine: {
    position: "absolute",
    top: "2%",
    left: "42%",
    right: "42%",
    height: 4,
    borderRadius: radii.pill,
    backgroundColor: FIELD_LINE,
  },
  bottomGoalLine: {
    position: "absolute",
    bottom: "2%",
    left: "42%",
    right: "42%",
    height: 4,
    borderRadius: radii.pill,
    backgroundColor: FIELD_LINE,
  },
  softZoneLine: {
    position: "absolute",
    left: "6%",
    right: "6%",
    height: 1,
    backgroundColor: FIELD_LINE_SOFT,
  },
  courtLeftLine: {
    position: "absolute",
    left: "50%",
    top: "4%",
    bottom: "4%",
    width: 1,
    backgroundColor: FIELD_LINE_SOFT,
  },
  courtRightLine: {
    position: "absolute",
    left: "24%",
    top: "4%",
    bottom: "4%",
    width: 1,
    backgroundColor: FIELD_LINE_SOFT,
  },
  courtTopLane: {
    position: "absolute",
    left: "34%",
    right: "34%",
    top: "4%",
    height: "19%",
    borderWidth: 2,
    borderTopWidth: 0,
    borderColor: FIELD_LINE,
  },
  courtBottomLane: {
    position: "absolute",
    left: "34%",
    right: "34%",
    bottom: "4%",
    height: "19%",
    borderWidth: 2,
    borderBottomWidth: 0,
    borderColor: FIELD_LINE,
  },
  courtTopArc: {
    position: "absolute",
    left: "28%",
    right: "28%",
    top: "14%",
    height: "18%",
    borderBottomWidth: 2,
    borderColor: FIELD_LINE,
    borderRadius: 999,
  },
  courtBottomArc: {
    position: "absolute",
    left: "28%",
    right: "28%",
    bottom: "14%",
    height: "18%",
    borderTopWidth: 2,
    borderColor: FIELD_LINE,
    borderRadius: 999,
  },
  cricketOval: {
    position: "absolute",
    left: "9%",
    right: "9%",
    top: "10%",
    bottom: "10%",
    borderWidth: 2,
    borderColor: FIELD_LINE,
    borderRadius: 999,
  },
  cricketPitch: {
    position: "absolute",
    left: "41%",
    right: "41%",
    top: "34%",
    bottom: "34%",
    borderWidth: 2,
    borderRadius: radii.sm,
    backgroundColor: "rgba(238,202,142,0.24)",
  },
  cricketCrease: {
    position: "absolute",
    left: "35%",
    right: "35%",
    height: 2,
    backgroundColor: FIELD_LINE,
  },
  baseballDiamond: {
    position: "absolute",
    width: "54%",
    aspectRatio: 1,
    left: "23%",
    top: "39%",
    borderWidth: 2,
    transform: [{ rotate: "45deg" }],
  },
  baseballInfieldArc: {
    position: "absolute",
    left: "16%",
    right: "16%",
    top: "34%",
    height: "44%",
    borderTopWidth: 2,
    borderColor: FIELD_LINE_SOFT,
    borderRadius: 999,
  },
  basePoint: {
    position: "absolute",
    width: 10,
    height: 10,
    borderRadius: 999,
    backgroundColor: "#ffffffeb",
  },
  homeBase: {
    left: "50%",
    top: "75%",
    marginLeft: -5,
  },
  firstBase: {
    left: "72%",
    top: "56%",
  },
  secondBase: {
    left: "50%",
    top: "37%",
    marginLeft: -5,
  },
  thirdBase: {
    left: "25%",
    top: "56%",
  },
});
export default TacticalSurface;
