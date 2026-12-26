import React from "react";
import { Animated, StyleSheet, View } from "react-native";
import Svg, { Defs, G, LinearGradient, Path, Stop } from "react-native-svg";
import { useUI } from "./Kit";

// Shared outlines keep the bevel and letter spacing consistent across platforms.
const team = [
  "M1 3H25V9H17V30H9V9H1Z",
  "M39 22H26Q26.6 26 31 26Q34 26 36 24L39 28Q36 31 30 31Q19 31 19 20Q19 9 30 9Q41 9 39 22ZM26 18H33Q33 14 30 14Q26.6 14 26 18Z",
  "M55 10H62V30H55V28Q53 31 49 31Q41 31 41 20Q41 9 49 9Q53 9 55 12ZM55 20Q55 15 51.5 15Q48 15 48 20Q48 25 51.5 25Q55 25 55 20Z",
  "M65 10H72V12Q74 9 78 9Q82 9 84 12.5Q87 9 91 9Q98 9 98 17V30H91V18Q91 15 88.5 15Q85 15 85 19V30H78V18Q78 15 75.5 15Q72 15 72 19V30H65Z",
].join(" ");
const up = [
  "M101 3H109V19Q109 24 113.5 24Q118 24 118 19V3H126V19Q126 31 113.5 31Q101 31 101 19Z",
  "M129 10H136V12Q138 9 142 9Q150 9 150 20Q150 31 142 31Q138 31 136 28V37H129ZM136 20Q136 25 139.5 25Q143 25 143 20Q143 15 139.5 15Q136 15 136 20Z",
].join(" ");

function UpLetters({ colors, dark }) {
  const id = "brandUp" + React.useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <Svg width="100%" height="100%" viewBox="0 0 159 41" aria-hidden>
      <Defs>
        <LinearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0" stopColor={colors[0]} />
          <Stop offset="1" stopColor={colors[1]} />
        </LinearGradient>
      </Defs>
      <G transform="translate(7 0) skewX(-11)" fillRule="evenodd">
        <Path transform="translate(0 2)" opacity={dark ? 0.8 : 0.35} d={up} fill={colors[2]} />
        <Path d={up} fill={"url(#" + id + ")"} />
      </G>
    </Svg>
  );
}

export default function TeamUpBrand() {
  const { c, accentFade } = useUI();
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="TeamUp"
      style={{ width: 144, height: 42 }}
    >
      <Svg width="100%" height="100%" viewBox="0 0 159 41" aria-hidden>
        <Defs>
          <LinearGradient id="brandTeam" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0" stopColor={c.dark ? "#FFFFFF" : "#284B42"} />
            <Stop offset="1" stopColor={c.dark ? "#DBECE7" : "#0D211B"} />
          </LinearGradient>
        </Defs>
        <G transform="translate(7 0) skewX(-11)" fillRule="evenodd">
          <G transform="translate(0 2)" opacity={c.dark ? 0.8 : 0.35}>
            <Path d={team} fill="#637D75" />
          </G>
          <Path d={team} fill="url(#brandTeam)" />
        </G>
      </Svg>
      <View style={StyleSheet.absoluteFill}>
        <UpLetters colors={c.wordmark} dark={c.dark} />
      </View>
      {accentFade && (
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: accentFade.opacity }]}>
          <UpLetters colors={accentFade.wordmark} dark={c.dark} />
        </Animated.View>
      )}
    </View>
  );
}
