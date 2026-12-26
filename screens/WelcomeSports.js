import React, { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import { UI, useUI, T, Icon, Row, Tap } from "../components/Kit";
import { CardColor, Gloss, Medallion } from "../components/CardFinish";
import { DeckAction } from "../components/DeckUI";
import SportTexture from "../components/SportTexture";
import TeamUpBrand from "../components/TeamUpBrand";
import { SPORTS } from "../utils/sports";
import { sportFinishes, sportTheme } from "../utils/sportTheme";

function SportTile({ item, selected, toggle, height }) {
  const { busy, wide, c } = useUI();
  const colors = sportFinishes[item.name];
  const id = "welcome" + item.name;
  const compact = height < 100;
  return (
    <Tap
      accessibilityRole="checkbox"
      accessibilityLabel={item.name}
      accessibilityState={{ checked: selected, disabled: busy }}
      disabled={busy}
      onPress={toggle}
      style={{
        flex: 1,
        height,
        backgroundColor: colors[2],
        borderRadius: 21,
        overflow: "hidden",
        padding: compact ? 9 : 13,
        justifyContent: "space-between",
      }}
    >
      <CardColor gradient={id} colors={colors} />
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { opacity: selected ? 1 : 0.73 }]}
      >
        <SportTexture sport={item.name} id={id} height={height} />
      </View>
      <Gloss accent={colors[0]} />
      <Row
        style={{ justifyContent: "space-between", alignItems: "flex-start" }}
      >
        <Medallion small colors={colors}>
          <Icon
            name={item.icon}
            color={colors[2]}
            size={compact ? 19 : wide ? 27 : 23}
          />
        </Medallion>
        <View
          style={{
            width: 26,
            height: 26,
            borderRadius: 13,
            alignItems: "center",
            justifyContent: "center",
            borderColor: selected ? "white" : "#FFFFFF85",
            borderWidth: 1,
            backgroundColor: selected ? "white" : "#08101C99",
          }}
        >
          <Icon
            name={selected ? "check-bold" : "plus"}
            color={selected ? colors[2] : "white"}
            size={17}
          />
        </View>
      </Row>
      <T
        bold
        size={wide ? 18 : 16}
        color="white"
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{
          textShadowColor: "#000A",
          textShadowRadius: 4,
          textShadowOffset: { width: 0, height: 1 },
        }}
      >
        {item.name}
      </T>
      {selected && (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              borderRadius: 21,
              borderColor: c.dark ? "white" : c.ink,
              borderWidth: 3,
            },
          ]}
        />
      )}
    </Tap>
  );
}

export default function WelcomeSports({ choose }) {
  const ui = useUI();
  const { width, height: windowHeight, fontScale } = useWindowDimensions();
  const [selected, setSelected] = useState(() =>
    SPORTS.filter((s) => ui.options.favorites.includes(s.name)).map(
      (s) => s.name,
    ),
  );
  const [room, measure] = useState(0);
  const first = selected[0];
  const c = {
    ...ui.c,
    ...sportTheme(
      first || "Football",
      ui.c.dark,
      ui.options.matchGameAccent !== false,
    ),
  };
  const cols = width >= 800 ? 5 : width >= 560 ? 3 : 2;
  const rows = Math.ceil(SPORTS.length / cols);
  const pad = ui.wide ? 24 : 16;
  const tight = windowHeight < 720;
  const gap = ui.wide ? 14 : tight ? 7 : 10;
  const tileHeight = Math.max(
    (tight ? 78 : 88) + Math.max(0, fontScale - 1) * 25,
    Math.min(
      ui.wide ? 178 : 128,
      Math.floor(((room || windowHeight - 224) - gap * (rows - 1) - 8) / rows),
    ),
  );
  const toggle = (name) =>
    setSelected((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name],
    );
  const landscape = windowHeight < 500;
  return (
    <UI.Provider value={{ ...ui, c }}>
      <View
        style={{
          flex: 1,
          width: "100%",
          maxWidth: 1024,
          alignSelf: "center",
          justifyContent: "center",
        }}
      >
        <View
          style={{
            paddingHorizontal: pad,
            paddingTop: tight ? 2 : 9,
            paddingBottom: tight ? 6 : 16,
            gap: 5,
          }}
        >
          {!landscape && (
            <View style={{ alignSelf: "center", marginBottom: tight ? 0 : 8 }}>
              <TeamUpBrand />
            </View>
          )}
          <T
            bold
            accessibilityRole="header"
            size={landscape ? 22 : ui.wide ? 36 : width < 360 ? 25 : 29}
          >
            Choose your sports
          </T>
          {!landscape && (
            <T color={c.muted} size={15}>
              Pick one or more to show on Home.
            </T>
          )}
        </View>
        <ScrollView
          showsVerticalScrollIndicator={false}
          style={{ flex: 1, maxHeight: cols === 5 ? 400 : undefined }}
          onLayout={(e) => measure(e.nativeEvent.layout.height)}
          contentContainerStyle={{
            gap,
            paddingHorizontal: pad,
            paddingBottom: 8,
          }}
        >
          {Array.from({ length: rows }, (_, i) => (
            <Row key={i} style={{ gap }}>
              {Array.from({ length: cols }, (_, j) => {
                const item = SPORTS[i * cols + j];
                return item ? (
                  <SportTile
                    key={item.name}
                    item={item}
                    height={tileHeight}
                    selected={selected.includes(item.name)}
                    toggle={() => toggle(item.name)}
                  />
                ) : (
                  <View key={j} style={{ flex: 1 }} />
                );
              })}
            </Row>
          ))}
        </ScrollView>
        <Row
          style={{
            paddingHorizontal: pad,
            paddingVertical: tight ? 6 : 12,
            gap: 12,
          }}
        >
          <View accessibilityLiveRegion="polite" style={{ flex: 1, gap: 3 }}>
            <Row style={{ gap: 6 }}>
              <Icon name="cards-outline" color={c.green} size={20} />
              <T bold size={16}>
                {selected.length} selected
              </T>
            </Row>
            <T color={c.muted} size={13}>
              {first ? first + " opens first" : "Pick at least one"}
            </T>
          </View>
          <DeckAction
            label="Continue"
            icon="arrow-right"
            style={{ flex: 1.15, flexDirection: "row-reverse", minHeight: 54 }}
            disabled={!first || ui.busy}
            onPress={() => choose(first, selected)}
          />
        </Row>
      </View>
    </UI.Provider>
  );
}
