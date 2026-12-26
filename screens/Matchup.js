import React, { useState } from "react";
import { View, useWindowDimensions } from "react-native";
import { useUI } from "../components/Kit";
import MatchupImage from "./MatchupImage";
import TacticalSurface from "../components/TacticalSurface";
import { Marker } from "./Pitch";
import { markerSpan } from "../utils/sports";
import { matchupProjection, matchupHeight } from "../utils/lineup";

export default function Matchup({ copies, pair, solo, bottom }) {
  const {
    c,
    options: { sharing },
  } = useUI();
  const [width, resize] = useState(320);
  const { height: screenHeight } = useWindowDimensions();
  const sides = pair.map((index, side) => {
    const team = copies[index];
    const projection = solo
      ? { positions: team.positions, scaled: team.positions }
      : matchupProjection(team, pair.length === 1 ? bottom : side === 1);
    const players = new Map(team.players.map((p) => [p.id, p]));
    const { positions } = projection;
    const bench = team.players.filter(
      (p) => !positions.some((pos) => pos.playerId === p.id),
    );
    return { team, index, bench, players, ...projection };
  });
  const sport = sides[0].team.sport;
  const height = solo
    ? Math.max(360, Math.min(700, width * 1.32))
    : matchupHeight(
        sides.map((s) => s.team),
        width,
        screenHeight,
      );
  const label = (team, p) =>
    sharing.names
      ? p.name.replace(/\s*\(Demo\)$/, "")
      : "Player " + (team.players.findIndex((x) => x.id === p.id) + 1);
  const field = (
    <View
      style={{
        width: "100%",
        maxWidth: 550,
        alignSelf: "center",
        height,
        borderRadius: 0,
        overflow: "hidden",
        backgroundColor: c.card,
      }}
      onLayout={(e) => resize(e.nativeEvent.layout.width)}
    >
      <TacticalSurface sportName={sport} />
      {sides.map(({ team, index }, i) => (
        <View
          key={index}
          pointerEvents="none"
          style={{
            position: "absolute",
            height: 5,
            left: 0,
            right: 0,
            backgroundColor: team.kit,
            ...(i ? { bottom: 0 } : { top: 0 }),
          }}
        />
      ))}
      {sides.map((side) =>
        side.positions.map((pos, i) => {
          const player = side.players.get(pos.playerId);
          return (
            player && (
              <Marker
                key={side.index + "-" + player.id}
                kit={side.team.kit}
                p={{ ...player, name: label(side.team, player) }}
                numbers={sharing.numbers}
                x={pos.x}
                y={pos.y}
                width={width}
                height={height}
                index={i}
                span={markerSpan(side.scaled, i)}
              />
            )
          );
        }),
      )}
    </View>
  );
  return (
    <MatchupImage sides={sides} width={width} height={height} label={label}>
      {field}
    </MatchupImage>
  );
}
