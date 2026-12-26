import React from "react";
import { glassFinish } from "../utils/sportTheme";
import { StyleSheet, View } from "react-native";
import Svg, {
  Circle,
  Defs,
  G,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from "react-native-svg";

export function CardColor({ colors, gradient }) {
  if (colors === glassFinish) {
    return (
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={gradient} x1="0%" y1="0%" x2="62%" y2="100%">
            <Stop offset="0" stopColor="#F4FFFF" stopOpacity=".52"/>
            <Stop offset=".19" stopColor="#B2DAEC" stopOpacity=".19"/>
            <Stop offset=".54" stopColor="#456078" stopOpacity=".14"/>
            <Stop offset=".88" stopColor="#132A41" stopOpacity=".28"/>
            <Stop offset="1" stopColor="#B0D8F4" stopOpacity=".2"/>
          </LinearGradient>
          <LinearGradient id={gradient+"shine"} x1="0%" y1="0%" x2="100%" y2="15%">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0"/>
            <Stop offset=".58" stopColor="#F2FCFF" stopOpacity=".15"/>
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity=".02"/>
          </LinearGradient>
        </Defs>
        <Rect width="100" height="100" fill={"url(#"+gradient+")"}/>
        <Path d="M0 0H100V12Q70 44 0 52Z" fill={"url(#"+gradient+"shine)"}/>
        <Path d="M0 1H100 M0 99H100" stroke="#DFF8FF" strokeOpacity=".38" strokeWidth="1"/>
      </Svg>
    );
  }
  const [accent, mid, base] = colors;
  return (
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
      <Defs>
        <LinearGradient id={gradient} x1="0%" y1="0%" x2="75%" y2="100%">
          <Stop offset="0" stopColor={accent} stopOpacity="0.94" />
          <Stop offset="0.15" stopColor={mid} stopOpacity="0.92" />
          <Stop offset="0.72" stopColor={base} stopOpacity="0.88" />
          <Stop offset="1" stopColor={mid} stopOpacity="0.68" />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={"url(#" + gradient + ")"} />
    </Svg>
  );
}

export function Medallion({ children, colors, small = false }) {
  const [accent, mid] = colors;
  return (
    <View
      style={[
        styles.socket,
        small && { padding: 2, backgroundColor: mid + "35" },
      ]}
    >
      <View
        style={[
          styles.badge,
          { backgroundColor: accent, borderBottomColor: mid },
          small && {
            padding: 6,
            borderBottomWidth: 3,
            elevation: 1,
            shadowOpacity: 0.18,
          },
        ]}
      >
        {children}
      </View>
    </View>
  );
}

export function CardRim({ accent }) {
  return (
    <View
      pointerEvents="none"
      style={[styles.rim, { borderBottomColor: accent + "70" }]}
    />
  );
}

// Keep the sheen behind content so field gestures and focus rings stay unobstructed.
export function PanelFinish({ dark, tint }) {
  const id = "panel" + React.useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <View pointerEvents="none" style={styles.surface}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0%" y1="0%" x2="70%" y2="100%">
            <Stop
              offset="0"
              stopColor={tint}
              stopOpacity={dark ? 0.16 : 0.09}
            />
            <Stop
              offset="0.28"
              stopColor={tint}
              stopOpacity={dark ? 0.046 : 0.018}
            />
            <Stop offset="0.76" stopColor={tint} stopOpacity="0" />
            <Stop
              offset="1"
              stopColor={tint}
              stopOpacity={dark ? 0.065 : 0.035}
            />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={"url(#" + id + ")"} />
      </Svg>
      <View
        style={[
          styles.rim,
          {
            borderColor: "transparent",
            borderTopColor: dark ? "#FFFFFF38" : "#FFFFFF",
            borderBottomColor: dark ? "#00000036" : "#092B2110",
          },
        ]}
      />
    </View>
  );
}

function Jersey({ transform, fill, ink }) {
  const shape =
    "M22 4 L33 1 Q40 13 47 1 L58 4 L79 21 L66 37 L59 32 L59 76 Q40 80 21 76 L21 32 L14 37 L1 21 Z";
  return (
    <G transform={transform}>
      <Path d={shape} transform="translate(0 4)" fill="#00281F" />
      <Path d={shape} fill={fill} stroke="#E3FFF3" strokeWidth="1.2" />
      <Path
        d="M5 25L18 10 M62 10L75 25 M29 3Q40 22 51 3"
        stroke={ink}
        strokeWidth="3"
        fill="none"
      />
      <Path d="M22 57L58 23V76Q40 80 22 76Z" fill="#002C25" opacity="0.10" />
      <Path
        d="M30 28H49L37 53"
        stroke={ink}
        strokeWidth="6"
        strokeLinejoin="round"
        fill="none"
      />
    </G>
  );
}

function Trophy() {
  return (
    <G transform="rotate(11 63 50)">
      <Path
        d="M37 16H14Q14 51 52 52M90 16H113Q113 51 74 52"
        fill="none"
        stroke="#874509"
        strokeWidth="11"
      />
      <Path
        d="M37 13H14Q14 48 52 49M90 13H113Q113 48 74 49"
        fill="none"
        stroke="#FFDA64"
        strokeWidth="7"
      />
      <Path
        d="M32 9H95Q92 56 69 61V73L82 80H45L58 73V61Q35 56 32 9"
        fill="#DE840E"
        stroke="#753501"
        strokeWidth="3"
      />
      <Path
        d="M33 9H86Q82 56 63 57Q38 56 33 9M59 56H65V74L52 78H45L59 72Z"
        fill="#FFD452"
      />
      <Path d="M40 11Q45 48 59 50Q51 41 51 11Z" fill="#FFF4AF" />
      <Path
        d="M63 18L68 27L79 29L71 36L73 47L63 42L53 47L55 36L47 29L58 27Z"
        fill="#BC6507"
      />
      <Rect
        x="28"
        y="4"
        width="71"
        height="9"
        rx="4"
        fill="#FFE282"
        stroke="#FFF3BC"
        strokeWidth="2"
      />
      <Rect
        x="37"
        y="78"
        width="53"
        height="16"
        rx="4"
        fill="#482711"
        stroke="#FFCF50"
        strokeWidth="2"
      />
      <Rect x="49" y="82" width="29" height="8" rx="2" fill="#FFDB70" />
    </G>
  );
}
function ScoreDisplay() {
  return (
    <G transform="rotate(10 63 50)">
      <Rect x="6" y="17" width="114" height="73" rx="10" fill="#440D22" />
      <Rect
        x="6"
        y="11"
        width="114"
        height="73"
        rx="10"
        fill="#230F21"
        stroke="#FFABB1"
        strokeWidth="3"
      />
      <Rect x="12" y="18" width="47" height="59" rx="5" fill="#A41635" />
      <Rect x="67" y="18" width="47" height="59" rx="5" fill="#443243" />
      <Path
        d="M24 32H46V47H24V63H46 M84 32H94V63"
        fill="none"
        stroke="#FFF4E9"
        strokeWidth="7"
        strokeLinecap="square"
      />
      <Path d="M10 48H116" stroke="#210A18" strokeWidth="2" opacity=".65" />
      <Path d="M14 14H109L10 48V20Z" fill="#FFFFFF" opacity=".13" />
    </G>
  );
}
function Squad() {
  return (
    <G>
      {[
        [27, 22, "#BF97EC"],
        [99, 22, "#BF97EC"],
        [63, 12, "#ECDDFF"],
      ].map(([x, y, color]) => (
        <G key={x} transform={"translate(" + x + " " + y + ")"}>
          <Path
            d="M-26 64V55Q-26 35 0 35Q26 35 26 55V64Z"
            fill={color}
            stroke="#53258E"
            strokeWidth="4"
          />
          <Circle
            cx="0"
            cy="16"
            r="17"
            fill={color}
            stroke="#53258E"
            strokeWidth="4"
          />
          <Path
            d="M-11 14Q-9 5 1 5"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="3"
            opacity=".65"
          />
        </G>
      ))}
      <Circle
        cx="83"
        cy="72"
        r="18"
        fill="#6AF3BB"
        stroke="#39205E"
        strokeWidth="4"
      />
      <Path
        d="M74 72L80 78L92 65"
        fill="none"
        stroke="#193F40"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </G>
  );
}
function ActionArt({ type }) {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 126 100">
      {type === "tournament" ? (
        <Trophy />
      ) : type === "scoreboard" ? (
        <ScoreDisplay />
      ) : type === "attendance" ? (
        <Squad />
      ) : type === "quick" ? (
        <>
          <Jersey
            transform="translate(0 16) rotate(-12 40 40) scale(.86)"
            fill="#129977"
            ink="#CEFDE5"
          />
          <Jersey
            transform="translate(43 5) rotate(13 40 40)"
            fill="#A4FCD4"
            ink="#04674C"
          />
        </>
      ) : (
        <G transform="rotate(14 65 46)">
          <Rect x="13" y="10" width="105" height="76" rx="9" fill="#041F46" />
          <Rect
            x="13"
            y="6"
            width="105"
            height="76"
            rx="9"
            fill="#287BC2"
            stroke="#ACDFFF"
            strokeWidth="2"
          />
          <Path
            d="M65 7V81 M13 24H31V64H13 M118 24H100V64H118"
            stroke="#AFE2FF"
            strokeWidth="1.6"
            fill="none"
          />
          <Circle
            cx="65"
            cy="44"
            r="14"
            fill="none"
            stroke="#AFE2FF"
            strokeWidth="1.6"
          />
          <Path
            d="M42 24L81 43L42 62"
            stroke="white"
            strokeDasharray="4 3"
            strokeWidth="2"
            fill="none"
          />
          {[
            [21, 44],
            [42, 24],
            [42, 62],
            [81, 43],
            [98, 20],
            [99, 65],
          ].map(([x, y], i) => (
            <G key={i}>
              <Circle cx={x} cy={y + 3} r="7" fill="#063668" />
              <Circle
                cx={x}
                cy={y}
                r="6.5"
                fill={i < 4 ? "#DCF5FF" : "#62E1CE"}
                stroke="white"
              />
            </G>
          ))}
        </G>
      )}
    </Svg>
  );
}

export function ActionFinish({ type, wide, horizontal, colors, previous = false }) {
  return (
    <View pointerEvents="none" style={styles.surface} aria-hidden>
      <CardColor colors={colors} gradient={(previous ? "previousAction" : "action") + type} />
      <View
        style={{
          position: "absolute",
          right: horizontal ? 0 : 4,
          top: horizontal ? "8%" : "6%",
          width: horizontal ? "24%" : "46%",
          maxWidth: wide ? 184 : 118,
          height: horizontal ? "84%" : "46%",
          opacity: 0.86,
        }}
      >
        <ActionArt type={type} />
      </View>
      <Gloss accent={colors[0]} />
    </View>
  );
}

export function Gloss({ accent }) {
  return (
    <>
      <View style={styles.glint} />
      <CardRim accent={accent} />
    </>
  );
}

const styles = StyleSheet.create({
  surface: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 21,
    overflow: "hidden",
  },
  glint: {
    position: "absolute",
    top: "-70%",
    left: "-25%",
    width: "150%",
    height: "100%",
    backgroundColor: "#E2FFF90B",
    borderBottomWidth: 1,
    borderBottomColor: "#FFFFFF18",
    transform: [{ rotate: "-12deg" }],
  },
  socket: {
    padding: 4,
    borderRadius: 60,
    backgroundColor: "#00000055",
    borderBottomWidth: 2,
    borderBottomColor: "#FFFFFF55",
  },
  badge: {
    padding: 10,
    borderRadius: 60,
    borderWidth: 2,
    borderTopColor: "#FFFFFF",
    borderColor: "#FFFFFF88",
    borderBottomWidth: 5,
    shadowColor: "#001E12",
    shadowRadius: 4,
    shadowOpacity: 0.6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  rim: {
    borderRadius: 20,
    ...StyleSheet.absoluteFillObject,
    borderWidth: 1,
    borderColor: "#FFFFFF38",
    borderTopColor: "#FFFFFFA6",
    borderBottomWidth: 3,
  },
});
