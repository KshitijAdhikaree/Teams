import React from "react";
import { View } from "react-native";
import Svg, { Circle, ClipPath, Defs, G, Path, Pattern, RadialGradient, Rect, Stop } from "react-native-svg";

// A close-up of the equipment on the right edge of each card.
function Panels({ sport, grain }) {
  switch (sport) {
    case "Football":
      return (
        <G stroke="#49505A" strokeWidth="1.4">
          <Path d="M60 57L41 21 64 1M41 21L5 36M57 92L19 105 1 80M19 105L34 147M90 114L90 153 60 171M90 153L135 163M117 89L156 104 180 79M156 104L141 149M111 52L132 20 112 1M132 20L166 29" fill="none" />
          <Path fill="#141A22" d="M60 57L85 38 111 52 117 89 90 114 57 92ZM19 105L34 147 3 137 0 96ZM41 21L5 36 37 0 64 1ZM132 20L112 1 163 4 166 29ZM156 104L180 79 181 136 141 149ZM90 153L135 163 111 188 60 171Z" />
        </G>
      );
    case "Basketball":
      return (
        <G>
          <Rect width="180" height="180" fill={grain} />
          <Path d="M-5 42Q92 47 180 130M119 -5Q45 90 67 186M26 9C10 82 148 74 132 182M180 70Q70 59 60 -10" stroke="#28180F" strokeWidth="5" fill="none" />
        </G>
      );
    case "Cricket":
      return [-7,-3,3,7].map(x => (
        <Path key={x} transform={"translate(" + x + " 0)"} d="M118 -6Q20 70 73 189" stroke="#FFEBCD" strokeWidth="2.3" strokeDasharray="5 3" fill="none" />
      ));
    case "Baseball":
      return ["M10 9C119 34 77 130 4 139", "M152 0Q67 76 157 185"].map(d => (
        <G key={d} fill="none">
          <Path d={d} stroke="#9D7767" strokeWidth="1.6" />
          <Path d={d} stroke="#C52536" strokeWidth="13" strokeDasharray="2.5 6" />
        </G>
      ));
    case "Volleyball":
      return (
        <G stroke="#F8D13D" strokeWidth="1.6">
          <Path fill="#1256B6" d="M76 90Q102 18 39 -5L123 -5Q162 66 76 90M76 90Q127 132 183 58L186 137Q108 176 76 90M76 90Q-1 88 18 12L-7 80Q-3 159 76 90" />
          <Path fill="none" stroke="#B99418" d="M76 90Q20 163 100 187M76 90Q9 17 64 -2M76 90Q164 77 177 12" />
        </G>
      );
    case "Futsal":
      return (
        <G fill="#008EB6">
          <Path d="M-5 102L55 24 114 37 72 48 11 144ZM65 190L31 125 67 68 58 116 94 179ZM137 0L100 82 188 111 189 62 136 60 163 8Z" />
          <Path fill="#FF712A" d="M12 110L61 38 79 37 28 108ZM94 89L182 119 165 143Z" />
        </G>
      );
    case "Handball":
      return (
        <G stroke="#38244F" strokeWidth="3">
          <Path fill="#CC2958" d="M24 0L74 28 63 72 10 80 -9 57ZM63 72L112 59 143 97 117 144 70 128ZM70 128L40 177 0 144 12 99ZM112 59L135 0 169 8 181 71 143 97Z" />
          <Path fill="#35204E" d="M74 28L97 0 135 0 112 59 63 72ZM117 144L143 97 182 123 153 175 115 183Z" />
        </G>
      );
    case "Hockey":
      return <Rect width="180" height="180" fill={grain} />;
    default:
      return null;
  }
}

const colors = {
  Basketball: "#ED7826", Cricket: "#BD142C", Volleyball: "#FFDE37",
  Handball: "#FFDE67", Baseball: "#FFF6E6", Hockey: "#FFAE35",
};

// Keep the whole rotated silhouette and its shadow inside a square viewport.
// The wrapper fits the available space on both deck cards and picker tiles.
function RugbyBall({ id, height }) {
  const outline = "M4 59C4 37 46 4 92 4S180 37 180 59S138 114 92 114S4 81 4 59Z";
  const seams = "M4 59C44 38 140 38 180 59M4 59C41 116 143 116 180 59";
  const paint = name => "url(#" + id + name + ")";
  return (
    <View pointerEvents="none" style={{
      position: "absolute", right: "1%", width: "36%", maxWidth: height, height,
    }}>
      <Svg width="100%" height="100%" viewBox="0 0 160 160" preserveAspectRatio="xMidYMid meet">
        <Defs>
          <ClipPath id={id + "cover"}><Path d={outline} /></ClipPath>
          <Pattern id={id + "grip"} patternUnits="userSpaceOnUse" width="5" height="4.4">
            {[[1.25,1],[3.75,3.2]].map(([x,y]) => (
              <G key={x}>
                <Circle cx={x} cy={y+0.4} r="0.86" fill="#25180F" opacity="0.24" />
                <Circle cx={x} cy={y} r="0.78" fill="#FFFFFF" opacity="0.42" />
              </G>
            ))}
          </Pattern>
          <RadialGradient id={id + "light"} cx="45%" cy="30%" r="70%">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.57" />
            <Stop offset="0.38" stopColor="#FFF5D6" stopOpacity="0.04" />
            <Stop offset="0.58" stopColor="#5C3C30" stopOpacity="0.14" />
            <Stop offset="0.87" stopColor="#1D1018" stopOpacity="0.65" />
            <Stop offset="1" stopColor="#180D19" stopOpacity="0.82" />
          </RadialGradient>
        </Defs>
        <G transform="translate(80 78) rotate(-43) translate(-92 -59)">
          <Path d={outline} transform="translate(-3 4)" fill="#170909" opacity="0.35" />
          <Path d={outline} fill="#FAF7EA" stroke="#E2CDB2" strokeWidth="1.2" />
          <G clipPath={paint("cover")}>
            <Path d="M0 52Q28 7 108 19Q56 17 0 73ZM184 65Q160 104 70 91Q134 91 184 46Z" fill="#142439" />
            <Path d="M0 65Q44 14 118 24Q54 24 6 78ZM184 54Q139 100 57 84Q129 90 177 39Z" fill="#D26623" />
            <Path d="M0 43Q32 7 86 12M186 75Q155 106 97 99" stroke="#B44B17" strokeWidth="3" fill="none" />
            <Path d={outline} fill={paint("grip")} />
            <Path d={seams} fill="none" stroke="#FFFFFF" strokeWidth="2.5" opacity="0.72" transform="translate(0 1)" />
            <Path d={seams} fill="none" stroke="#35251D" strokeWidth="1.7" opacity="0.72" />
            <Path d={seams} fill="none" stroke="#251712" strokeWidth="0.9" strokeDasharray="2 2" transform="translate(0 -2)" opacity="0.48" />
            <Circle cx="126" cy="54" r="3.3" fill="#A09788" />
            <Circle cx="126" cy="54" r="1.9" fill="#201F22" />
            <Path d={outline} fill={paint("light")} />
          </G>
        </G>
      </Svg>
    </View>
  );
}

export default React.memo(function SportTexture({ sport, id, height }) {
  if (sport === "Rugby") return <RugbyBall id={id} height={height} />;
  const url = key => "url(#" + id + key + ")";
  const dimples = sport === "Hockey";
  const pitch = dimples ? 11 : 4;
  return (
    <View pointerEvents="none" style={{ position: "absolute", right: 0, width: "36%", maxWidth: height * 1.15, height }}>
      <Svg width={height * 1.15} height={height} viewBox="0 0 172.5 150">
        <Defs>
          <ClipPath id={id + "clip"}><Circle cx="90" cy="90" r="89" /></ClipPath>
          <Pattern id={id + "grain"} patternUnits="userSpaceOnUse" width={pitch} height={pitch}>
            <Circle cx={pitch/2} cy={pitch/2} r={pitch/3} fill="#311705" opacity="0.26" />
            <Circle cx={pitch/2} cy={pitch/2 + 1} r={pitch/3} fill="#FFF6C7" opacity="0.24" />
          </Pattern>
          <RadialGradient id={id + "shine"} cx="37%" cy="25%" r="76%">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity=".39" />
            <Stop offset=".38" stopColor="#FFFFFF" stopOpacity="0" />
            <Stop offset=".76" stopColor="#090E19" stopOpacity=".22" />
            <Stop offset="1" stopColor="#03091A" stopOpacity=".84" />
          </RadialGradient>
        </Defs>
        {sport === "Badminton" ? (
          <G transform="translate(55 95) rotate(34)">
            <Path d="M-16 0L-48 -93Q0 -115 48 -93L16 0Z" fill="#EDFFF8" />
            {[-4,-3,-2,-1,0,1,2,3,4].map(i => <Path key={i} d={`M${i*3} 0L${i*11} -98`} stroke="#789995" strokeWidth="2" />)}
            <Path d="M-42 -75Q0 -85 42 -75M-25 -29Q0 -36 25 -29" stroke="white" strokeWidth="5" fill="none" />
            <Path d="M-17 0H17V12A17 17 0 0 1 -17 12Z" fill="#FFF6E2" />
            <Rect x="-18" y="-4" width="36" height="8" fill="#195042" />
          </G>
        ) : (
          <G transform="translate(6 0)" clipPath={url("clip")}>
            <Circle cx="90" cy="90" r="89" fill={colors[sport] || "#F7FAFE"} />
            <Panels sport={sport} grain={url("grain")} />
            <Circle cx="90" cy="90" r="89" fill={url("shine")} />
          </G>
        )}
      </Svg>
    </View>
  );
});
