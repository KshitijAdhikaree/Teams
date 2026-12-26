import React from "react";
import { StyleSheet } from "react-native";
import Svg, { G, Path, Rect, Circle, Ellipse } from "react-native-svg";
const tones = {
  Football: "#12744c",
  Futsal: "#096781",
  Basketball: "#ad6034",
  Rugby: "#42793b",
  Volleyball: "#086c80",
  Badminton: "#187565",
  Hockey: "#12629c",
  Handball: "#176792",
  Cricket: "#387c46",
  Baseball: "#296643",
};
const markings = {
  Football:
    "M74 18V99H246V18 M120 18V48H200V18 M130 18V8H190V18 M126 99Q160 135 194 99 M14 31Q27 31 27 18 M293 18Q293 31 306 31 M158 76H162",
  Futsal:
    "M60 18Q60 103 141 103H179Q260 103 260 18 M140 18V9H180V18 M158 150H162",
  Handball:
    "M50 18Q50 94 139 94H181Q270 94 270 18Z M138 18V8H182V18 M150 107H170 M156 69H164",
  Hockey:
    "M14 128H306 M91 18Q91 82 151 82H169Q229 82 229 18 M147 18V8H173V18 M158 45H162",
  Rugby: "M14 55H306 M14 132H306 M136 39V61H184V39",
  Basketball:
    "M118 18V110H202V18Z M30 18V64C46 209 274 209 290 64V18 M138 35H182 M138 49A22 22 0 0 0 182 49",
  Volleyball: "M38 18H282V240H38Z M38 166H282 M38 232H282",
  Badminton: "M14 44H306 M14 175H306 M160 18V175 M37 18V240 M283 18V240",
};
const dashed = {
  Rugby: "M14 75H306 M14 192H306 M36 55V240 M284 55V240 M78 55V240 M242 55V240",
  Hockey: "M69 18Q69 104 151 104H169Q251 104 251 18",
  Handball: "M21 18Q21 133 139 133H181Q299 133 299 18",
};
export default function TacticalSurface({ sportName: s }) {
  const wood = s === "Basketball",
    net = ["Volleyball", "Badminton"].includes(s);
  return (
    <Svg
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      width="100%"
      height="100%"
      viewBox="0 0 320 480"
      preserveAspectRatio="none"
    >
      <Rect width="320" height="480" fill={tones[s] || tones.Football} />
      {Array.from({ length: wood ? 32 : 8 }, (_, i) => (
        <Rect
          key={i}
          x="0"
          y={i * (wood ? 15 : 60)}
          width="320"
          height={wood ? 7 : 30}
          fill="#fff"
          opacity=".055"
        />
      ))}
      <G stroke="#ffffff" strokeOpacity=".79" strokeWidth="1.6" fill="none">
        {s === "Cricket" ? (
          <>
            <Ellipse cx="160" cy="240" rx="150" ry="226" />
            <Ellipse cx="160" cy="240" rx="94" ry="134" strokeDasharray="5 5" />
            <Rect
              x="137"
              y="179"
              width="46"
              height="122"
              fill="#ad915c"
              stroke="none"
            />
            <Path d="M133 195H187 M133 285H187 M144 182V201 M176 182V201 M144 278V298 M176 278V298 M144 188H176 M144 292H176" />
          </>
        ) : s === "Baseball" ? (
          <>
            <Path fill="#397c45" d="M160 420L8 243V113Q160 -59 312 113V243Z" />
            <Path
              fill="#ab7049"
              stroke="none"
              d="M160 420L40 280Q160 94 280 280Z"
            />
            <Path fill="#33814f" d="M160 420L63 307L160 194L257 307Z" />
            <Circle cx="160" cy="307" r="14" fill="#bf854e" />
            {[
              [160, 420],
              [63, 307],
              [160, 194],
              [257, 307],
            ].map(([x, y]) => (
              <Rect
                key={x + ":" + y}
                x={x - 5}
                y={y - 5}
                width="10"
                height="10"
                fill="white"
                rotation={45}
                origin={x + "," + y}
              />
            ))}
          </>
        ) : (
          <>
            {s !== "Volleyball" && (
              <Rect x="14" y="18" width="292" height="444" />
            )}
            {[0, 180].map((angle) => (
              <G key={angle} transform={"rotate(" + angle + " 160 240)"}>
                {wood && (
                  <>
                    <Rect
                      x="118"
                      y="18"
                      width="84"
                      height="92"
                      fill="#703828"
                    />
                    <Circle cx="160" cy="110" r="32" />
                    <Circle cx="160" cy="44" r="7" strokeWidth="3" />
                  </>
                )}
                <Path
                  d={markings[s] || markings.Football}
                  fill={
                    s === "Volleyball"
                      ? "#b86034"
                      : s === "Handball"
                        ? "#12456e"
                        : "none"
                  }
                />
                {dashed[s] && <Path d={dashed[s]} strokeDasharray="7 7" />}
              </G>
            ))}
            <Path d="M14 240H306" strokeWidth={net ? 4 : 1.6} />
            {["Football", "Basketball", "Futsal"].includes(s) && (
              <>
                <Circle cx="160" cy="240" r={s === "Football" ? 42 : 30} />
                <Circle cx="160" cy="240" r="2" fill="white" />
              </>
            )}
          </>
        )}
      </G>
    </Svg>
  );
}
