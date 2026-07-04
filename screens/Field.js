import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { PanGestureHandler, State } from "react-native-gesture-handler";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ViewShot, { captureRef } from "react-native-view-shot";
import * as Sharing from "expo-sharing";
import ActionButton from "../components/ActionButton";
import Player from "../components/Player";
import { buildFallbackSlots, getFormation, getSportMeta } from "../utils/sports";
import { normalizePlayer, saveLineup } from "../utils/storage";
import { colors, layout, pressedStyle, radii, shadows, spacing, typography } from "../utils/theme";

const FIELD_ASPECT_RATIO = 2 / 3;
const PLAYER_METRICS = {
  md: { width: 84, height: 62 },
  sm: { width: 68, height: 54 },
  xs: { width: 58, height: 48 },
};
const FIELD_LINE = "rgba(255,255,255,0.72)";
const FIELD_LINE_SOFT = "rgba(255,255,255,0.34)";
const APP_LOGO = require("../assets/icon.png");
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

const waitForPaint = () =>
  new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(resolve));
  });

const getTodayString = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const normalizeBoardTeams = (teams = []) =>
  teams.map((team, index) => ({
    ...team,
    id: team.id || `team-${index}`,
    name: team.name || `Team ${String.fromCharCode(65 + index)}`,
    players: (team.players || []).map(normalizePlayer),
  }));

const getSurfaceType = (sportName) => {
  if (sportName === "Cricket") return "oval";
  if (sportName === "Baseball") return "diamond";
  if (["Basketball", "Volleyball", "Badminton", "Futsal", "Handball"].includes(sportName)) {
    return "court";
  }
  return "field";
};

const getSurfaceColor = (sportName) => {
  if (["Basketball", "Volleyball", "Badminton"].includes(sportName)) return "#244054";
  if (["Futsal", "Handball"].includes(sportName)) return "#234a5a";
  if (sportName === "Baseball") return "#37533a";
  if (sportName === "Cricket") return "#31573a";
  return "#24533a";
};

const normalizeFormationSlot = (slot) => ({
  x: clamp(Number(slot?.x ?? 0.5), 0, 1),
  y: clamp(Number(slot?.y ?? 0.5), 0, 1),
});

const mirrorFormationSlot = (slot) => {
  const normalized = normalizeFormationSlot(slot);
  return {
    x: normalized.x,
    y: clamp(1 - normalized.y, 0, 1),
  };
};

const deriveBoardPlayers = (sourcePlayers = [], teams = []) => {
  const normalizedSource = sourcePlayers.map(normalizePlayer);
  if (!teams.length) return normalizedSource;

  const seen = new Set();
  const orderedPlayers = [];

  teams.forEach((team, teamIndex) => {
    (team.players || []).forEach((player, teamPlayerIndex) => {
      const normalized = normalizePlayer(player);
      if (seen.has(normalized.id)) return;

      seen.add(normalized.id);
      orderedPlayers.push({
        ...normalized,
        boardTeamId: team.id,
        boardTeamIndex: teamIndex,
        boardTeamPlayerIndex: teamPlayerIndex,
      });
    });
  });

  normalizedSource.forEach((player, index) => {
    if (seen.has(player.id)) return;

    orderedPlayers.push({
      ...player,
      boardTeamId: null,
      boardTeamIndex: teams.length,
      boardTeamPlayerIndex: index,
    });
  });

  return orderedPlayers;
};

const sampleFormationSlots = (formation, count) => {
  if (!count) return [];

  const sourceSlots = formation?.slots?.length ? formation.slots : buildFallbackSlots(count);
  if (count === sourceSlots.length) return sourceSlots;
  if (count === 1) return [sourceSlots[0] || { x: 0.5, y: 0.5 }];
  if (count < sourceSlots.length) {
    return Array.from({ length: count }, (_, index) => {
      const slotIndex = Math.round(index * ((sourceSlots.length - 1) / (count - 1)));
      return sourceSlots[slotIndex] || { x: 0.5, y: 0.5 };
    });
  }

  return buildFallbackSlots(count);
};

const mapTwoTeamFormationSlot = (slot, teamIndex) => {
  const orientedSlot = teamIndex === 0 ? mirrorFormationSlot(slot) : normalizeFormationSlot(slot);
  const minY = teamIndex === 0 ? 0.53 : 0.06;
  const maxY = teamIndex === 0 ? 0.94 : 0.47;

  return {
    x: orientedSlot.x,
    y: clamp(minY + orientedSlot.y * (maxY - minY), 0, 1),
  };
};

const TacticalSurface = ({ sportName, accent }) => {
  const surfaceType = getSurfaceType(sportName);

  return (
    <View style={[styles.surface, { backgroundColor: getSurfaceColor(sportName) }]}>
      {Array.from({ length: 8 }).map((_, index) => (
        <View
          key={`stripe-${index}`}
          pointerEvents="none"
          style={[
            styles.surfaceStripe,
            {
              top: `${index * 12.5}%`,
              backgroundColor: index % 2 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.035)",
            },
          ]}
        />
      ))}

      <View pointerEvents="none" style={styles.boundary} />

      {surfaceType === "field" && <FieldMarkings accent={accent} />}
      {surfaceType === "court" && <CourtMarkings accent={accent} sportName={sportName} />}
      {surfaceType === "oval" && <OvalMarkings accent={accent} />}
      {surfaceType === "diamond" && <DiamondMarkings accent={accent} />}
    </View>
  );
};

const FieldMarkings = ({ accent }) => (
  <>
    <View pointerEvents="none" style={styles.midLine} />
    <View pointerEvents="none" style={[styles.centerCircle, { borderColor: FIELD_LINE }]} />
    <View pointerEvents="none" style={[styles.centerSpot, { backgroundColor: accent }]} />
    <View pointerEvents="none" style={styles.topPenaltyBox} />
    <View pointerEvents="none" style={styles.bottomPenaltyBox} />
    <View pointerEvents="none" style={styles.topGoalBox} />
    <View pointerEvents="none" style={styles.bottomGoalBox} />
    <View pointerEvents="none" style={styles.topGoalLine} />
    <View pointerEvents="none" style={styles.bottomGoalLine} />
    {[22, 38, 62, 78].map((top) => (
      <View key={`field-zone-${top}`} pointerEvents="none" style={[styles.softZoneLine, { top: `${top}%` }]} />
    ))}
  </>
);

const CourtMarkings = ({ accent, sportName }) => (
  <>
    <View pointerEvents="none" style={styles.midLine} />
    <View pointerEvents="none" style={[styles.centerCircleCourt, { borderColor: FIELD_LINE }]} />
    <View pointerEvents="none" style={[styles.centerSpot, { backgroundColor: accent }]} />
    <View pointerEvents="none" style={styles.courtLeftLine} />
    <View pointerEvents="none" style={styles.courtRightLine} />
    <View pointerEvents="none" style={styles.courtTopLane} />
    <View pointerEvents="none" style={styles.courtBottomLane} />
    <View pointerEvents="none" style={styles.courtTopArc} />
    <View pointerEvents="none" style={styles.courtBottomArc} />
    {sportName !== "Basketball" && (
      <>
        <View pointerEvents="none" style={[styles.softZoneLine, { top: "26%" }]} />
        <View pointerEvents="none" style={[styles.softZoneLine, { top: "74%" }]} />
      </>
    )}
  </>
);

const OvalMarkings = ({ accent }) => (
  <>
    <View pointerEvents="none" style={styles.cricketOval} />
    <View pointerEvents="none" style={[styles.cricketPitch, { borderColor: accent }]} />
    <View pointerEvents="none" style={[styles.cricketCrease, { top: "40%" }]} />
    <View pointerEvents="none" style={[styles.cricketCrease, { top: "60%" }]} />
    <View pointerEvents="none" style={[styles.softZoneLine, { top: "50%" }]} />
  </>
);

const DiamondMarkings = ({ accent }) => (
  <>
    <View pointerEvents="none" style={[styles.baseballDiamond, { borderColor: FIELD_LINE }]} />
    <View pointerEvents="none" style={styles.baseballInfieldArc} />
    <View pointerEvents="none" style={[styles.basePoint, styles.homeBase, { backgroundColor: accent }]} />
    <View pointerEvents="none" style={[styles.basePoint, styles.firstBase]} />
    <View pointerEvents="none" style={[styles.basePoint, styles.secondBase]} />
    <View pointerEvents="none" style={[styles.basePoint, styles.thirdBase]} />
    <View pointerEvents="none" style={[styles.softZoneLine, { top: "58%" }]} />
  </>
);

const Field = ({ navigation, route }) => {
  const params = route.params || {};
  const lineup = params.lineup;
  const selectedSport = params.selectedSport || lineup?.sport || "Football";
  const sport = getSportMeta(selectedSport);
  const fieldRef = useRef(null);
  const boardBoundsRef = useRef(null);
  const dragStartRef = useRef({});
  const dragTouchOffsetRef = useRef({});
  const liveDragPositionRef = useRef({});
  const actionMenuProgress = useRef(new Animated.Value(0)).current;
  const actionPressScale = useRef(new Animated.Value(1)).current;
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [actionMenuOpen, setActionMenuOpen] = useState(false);
  const [selectedTeamId, setSelectedTeamId] = useState(null);
  const [editingLineupName, setEditingLineupName] = useState(false);
  const [activePlayerId, setActivePlayerId] = useState(null);

  const initialTeams = useMemo(
    () => normalizeBoardTeams(params.teams || lineup?.teams || []),
    [lineup?.id, params.teams],
  );

  const players = useMemo(() => {
    const sourcePlayers = lineup?.players?.length ? lineup.players : params.selectedPlayers || [];
    return deriveBoardPlayers(sourcePlayers, initialTeams);
  }, [lineup?.id, params.selectedPlayers, initialTeams]);

  const initialFormation = params.formationName || lineup?.formationName || sport.formations[0]?.name || "Custom";
  const [currentLineupId, setCurrentLineupId] = useState(lineup?.id || null);
  const [lineupName, setLineupName] = useState(lineup?.name || params.lineupName || `${selectedSport} ${initialFormation}`);
  const [formationName, setFormationName] = useState(initialFormation);
  const [opponent, setOpponent] = useState(lineup?.opponent || "");
  const [matchDate, setMatchDate] = useState(lineup?.matchDate || getTodayString());
  const [positions, setPositions] = useState([]);
  const [animations, setAnimations] = useState([]);
  const [saving, setSaving] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [shareWatermarkVisible, setShareWatermarkVisible] = useState(false);
  const [teams, setTeams] = useState(initialTeams);

  const playerKey = players.map((player) => `${player.id}:${player.boardTeamId || "solo"}`).join("|");
  const topOverlay = Math.max(insets.top + spacing.sm, spacing.lg);
  const edgePadding = width >= 700 ? spacing.xl : spacing.sm;
  const topChromeHeight = teams.length ? 126 : 68;
  const actionDockHeight = Math.max(92, insets.bottom + 84);
  const detailsButtonReserve = Math.max(70, insets.bottom + 60);
  const expandedSheetMaxHeight = Math.min(420, Math.max(300, height * 0.5));
  const availableWidth = Math.max(280, width - edgePadding * 2);
  const availableHeight = Math.max(360, height - topOverlay - topChromeHeight - detailsButtonReserve - spacing.md);
  const fieldMaxWidth = width >= 960 ? 900 : width >= 720 ? 790 : layout.maxBoardWidth;
  const boardWidth = Math.min(availableWidth, fieldMaxWidth, availableHeight * FIELD_ASPECT_RATIO);
  const boardHeight = boardWidth / FIELD_ASPECT_RATIO;
  const playerSize = players.length >= 11 || width < 390 ? "xs" : players.length >= 8 || width < 520 ? "sm" : "md";
  const playerMetrics = PLAYER_METRICS[playerSize];
  const dragWidth = Math.max(1, boardWidth - playerMetrics.width);
  const dragHeight = Math.max(1, boardHeight - playerMetrics.height);

  const selectedTeam = useMemo(
    () => teams.find((team) => team.id === selectedTeamId),
    [selectedTeamId, teams],
  );
  const panelOpen = !!selectedTeam;
  const actionMenuScale = actionMenuProgress.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] });
  const actionMenuTranslateY = actionMenuProgress.interpolate({ inputRange: [0, 1], outputRange: [10, 0] });
  const actionIconRotate = actionMenuProgress.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "90deg"] });
  const actionButtonScale = Animated.multiply(
    actionPressScale,
    actionMenuProgress.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] }),
  );

  const closeOverlayPanel = () => {
    setSelectedTeamId(null);
    setActionMenuOpen(false);
  };

  const updateTeamName = (teamId, nextName) => {
    setTeams((currentTeams) =>
      currentTeams.map((team) => (team.id === teamId ? { ...team, name: nextName } : team)),
    );
  };

  const finishLineupNameEditing = () => {
    setLineupName((currentName) => currentName.trim() || `${selectedSport} ${formationName}`);
    setEditingLineupName(false);
  };

  const buildFormationPositions = ({ includeSavedPositions = false } = {}) => {
    const formation = getFormation(selectedSport, formationName);
    const fallbackSlots = buildFallbackSlots(players.length);
    const formationSlots = sampleFormationSlots(formation, players.length);
    const savedByPlayer = includeSavedPositions
      ? new Map((lineup?.positions || []).map((position) => [position.playerId, position]))
      : new Map();

    const savedPositionFor = (player) => {
      const savedPosition = savedByPlayer.get(player.id);
      if (!savedPosition) return null;

      return {
        playerId: player.id,
        x: clamp(Number(savedPosition.x || 0), 0, 1),
        y: clamp(Number(savedPosition.y || 0), 0, 1),
      };
    };

    if (teams.length === 2) {
      const positionsByPlayer = new Map();

      teams.forEach((team, teamIndex) => {
        const teamPlayers = players.filter((player) => player.boardTeamId === team.id);
        const teamSlots = sampleFormationSlots(formation, teamPlayers.length);
        const teamFallbackSlots = buildFallbackSlots(teamPlayers.length);

        teamPlayers.forEach((player, playerIndex) => {
          const savedPosition = savedPositionFor(player);
          if (savedPosition) {
            positionsByPlayer.set(player.id, savedPosition);
            return;
          }

          const slot = teamSlots[playerIndex] || teamFallbackSlots[playerIndex] || { x: 0.5, y: 0.5 };
          const position = mapTwoTeamFormationSlot(slot, teamIndex);
          positionsByPlayer.set(player.id, { playerId: player.id, x: position.x, y: position.y });
        });
      });

      return players.map((player, index) => {
        const mappedPosition = positionsByPlayer.get(player.id);
        if (mappedPosition) return mappedPosition;

        const savedPosition = savedPositionFor(player);
        if (savedPosition) return savedPosition;

        const slot = mirrorFormationSlot(formationSlots[index] || fallbackSlots[index] || { x: 0.5, y: 0.5 });
        return { playerId: player.id, x: slot.x, y: slot.y };
      });
    }

    return players.map((player, index) => {
      const savedPosition = savedPositionFor(player);
      if (savedPosition) return savedPosition;

      const slot = mirrorFormationSlot(formationSlots[index] || fallbackSlots[index] || { x: 0.5, y: 0.5 });
      return { playerId: player.id, x: slot.x, y: slot.y };
    });
  };

  useEffect(() => {
    setCurrentLineupId(lineup?.id || null);
    setLineupName(lineup?.name || params.lineupName || `${selectedSport} ${initialFormation}`);
    setFormationName(initialFormation);
    setOpponent(lineup?.opponent || "");
    setMatchDate(lineup?.matchDate || getTodayString());
    setTeams(initialTeams);
    setSelectedTeamId(null);
    setEditingLineupName(false);
  }, [lineup?.id, selectedSport, initialTeams]);

  const toAbsolute = (position) => ({
    left: clamp(position.x, 0, 1) * dragWidth,
    top: clamp(position.y, 0, 1) * dragHeight,
  });

  const toNormalized = (left, top) => ({
    x: clamp(left / dragWidth, 0, 1),
    y: clamp(top / dragHeight, 0, 1),
  });

  const measureBoard = () => {
    const node = fieldRef.current;
    if (!node?.measureInWindow) return;

    node.measureInWindow((x, y, measuredWidth, measuredHeight) => {
      if (!measuredWidth || !measuredHeight) return;
      boardBoundsRef.current = {
        x,
        y,
        width: measuredWidth,
        height: measuredHeight,
      };
    });
  };

  const getBoardPointFromTouch = ({ absoluteX, absoluteY }) => {
    const bounds = boardBoundsRef.current;
    if (!bounds || !bounds.width || !bounds.height) return null;
    if (!Number.isFinite(absoluteX) || !Number.isFinite(absoluteY)) return null;

    return {
      x: (absoluteX - bounds.x) * (boardWidth / bounds.width),
      y: (absoluteY - bounds.y) * (boardHeight / bounds.height),
    };
  };

  const applyPositions = (nextPositions) => {
    setPositions(nextPositions);
    setAnimations(
      nextPositions.map((position) => {
        const absolute = toAbsolute(position);
        return new Animated.ValueXY({ x: absolute.left, y: absolute.top });
      }),
    );
  };

  useEffect(() => {
    applyPositions(
      buildFormationPositions({
        includeSavedPositions: !!lineup?.positions?.length && teams.length <= 1,
      }),
    );
    setActivePlayerId(null);
    setActionMenuOpen(false);
  }, [playerKey, selectedSport, formationName, lineup?.id, teams.length, dragWidth, dragHeight]);

  useEffect(() => {
    requestAnimationFrame(measureBoard);
  }, [boardWidth, boardHeight, topOverlay, topChromeHeight, detailsButtonReserve]);

  useEffect(() => {
    Animated.spring(actionMenuProgress, {
      toValue: actionMenuOpen ? 1 : 0,
      useNativeDriver: true,
      friction: 7,
      tension: 92,
    }).start();
  }, [actionMenuOpen, actionMenuProgress]);

  const movePlayerWithTouch = (event, index) => {
    const player = players[index];
    const panValue = animations[index];
    if (!player || !panValue) return;

    const point = getBoardPointFromTouch(event.nativeEvent);
    const start = dragStartRef.current[player.id] || toAbsolute(positions[index] || { x: 0.5, y: 0.5 });
    const touchOffset = dragTouchOffsetRef.current[player.id] || {
      x: playerMetrics.width / 2,
      y: playerMetrics.height / 2,
    };

    const nextLeft = point
      ? clamp(point.x - touchOffset.x, 0, dragWidth)
      : clamp(start.left + event.nativeEvent.translationX, 0, dragWidth);
    const nextTop = point
      ? clamp(point.y - touchOffset.y, 0, dragHeight)
      : clamp(start.top + event.nativeEvent.translationY, 0, dragHeight);

    liveDragPositionRef.current[player.id] = { left: nextLeft, top: nextTop };
    panValue.setValue({ x: nextLeft, y: nextTop });
  };

  const onHandlerStateChange = (event, index) => {
    const { state, translationX, translationY } = event.nativeEvent;
    const player = players[index];
    const panValue = animations[index];
    const current = positions[index] || { x: 0.5, y: 0.5 };
    const absolute = toAbsolute(current);

    if (state === State.BEGAN) {
      setActionMenuOpen(false);
      setActivePlayerId(player?.id || null);
      measureBoard();

      if (panValue) {
        panValue.stopAnimation();
        panValue.setValue({ x: absolute.left, y: absolute.top });
      }

      if (player) {
        const point = getBoardPointFromTouch(event.nativeEvent);
        dragStartRef.current[player.id] = absolute;
        dragTouchOffsetRef.current[player.id] = point
          ? {
              x: clamp(point.x - absolute.left, 0, playerMetrics.width),
              y: clamp(point.y - absolute.top, 0, playerMetrics.height),
            }
          : {
              x: playerMetrics.width / 2,
              y: playerMetrics.height / 2,
            };
      }
      return;
    }

    if (![State.END, State.CANCELLED, State.FAILED].includes(state)) return;

    if (!panValue) {
      setActivePlayerId(null);
      return;
    }

    panValue.stopAnimation();

    if (state !== State.END) {
      panValue.setValue({ x: absolute.left, y: absolute.top });
      if (player) {
        delete dragStartRef.current[player.id];
        delete dragTouchOffsetRef.current[player.id];
        delete liveDragPositionRef.current[player.id];
      }
      setActivePlayerId(null);
      return;
    }

    const livePosition = player ? liveDragPositionRef.current[player.id] : null;
    const nextLeft = clamp(livePosition?.left ?? absolute.left + translationX, 0, dragWidth);
    const nextTop = clamp(livePosition?.top ?? absolute.top + translationY, 0, dragHeight);
    const nextPosition = toNormalized(nextLeft, nextTop);

    panValue.setValue({ x: nextLeft, y: nextTop });
    setPositions((currentPositions) =>
      currentPositions.map((position, positionIndex) =>
        positionIndex === index ? { ...position, ...nextPosition } : position,
      ),
    );
    if (player) {
      delete dragStartRef.current[player.id];
      delete dragTouchOffsetRef.current[player.id];
      delete liveDragPositionRef.current[player.id];
    }
    setActivePlayerId(null);
  };

  const resetFormation = () => {
    applyPositions(buildFormationPositions());
    setActivePlayerId(null);
    setActionMenuOpen(false);
  };

  const handleSave = async () => {
    if (!players.length) return;

    setSaving(true);
    try {
      const saved = await saveLineup(selectedSport, {
        id: currentLineupId,
        name: lineupName,
        formationName,
        players,
        positions,
        teams,
        opponent,
        matchDate,
        createdAt: lineup?.createdAt,
      });
      setCurrentLineupId(saved.id);
      Alert.alert("Lineup saved", `${saved.name} is ready.`);
    } catch (error) {
      Alert.alert("Could not save lineup", error.message || "Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleShare = async () => {
    if (!fieldRef.current) return;

    setSharing(true);
    try {
      const available = await Sharing.isAvailableAsync();
      if (!available) {
        Alert.alert("Sharing unavailable", "This device cannot open a share sheet right now.");
        return;
      }

      setShareWatermarkVisible(true);
      await waitForPaint();

      const uri = await captureRef(fieldRef.current, {
        format: "png",
        quality: 1,
        result: "tmpfile",
      });
      await Sharing.shareAsync(uri, {
        dialogTitle: lineupName || `${selectedSport} lineup`,
      });
    } catch (error) {
      Alert.alert("Could not share lineup", error.message || "Please try again.");
    } finally {
      setShareWatermarkVisible(false);
      setSharing(false);
    }
  };

  const toggleActionMenu = () => {
    actionPressScale.setValue(0.9);
    Animated.spring(actionPressScale, {
      toValue: 1,
      useNativeDriver: true,
      friction: 4,
      tension: 160,
    }).start();
    setActionMenuOpen((open) => !open);
  };

  const saveFromMenu = () => {
    setActionMenuOpen(false);
    handleSave();
  };

  const shareFromMenu = () => {
    setActionMenuOpen(false);
    handleShare();
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
      <View style={styles.boardArea}>
        <View
          style={[
            styles.boardStage,
            {
              paddingTop: topOverlay + topChromeHeight,
              paddingBottom: detailsButtonReserve + spacing.md,
              paddingHorizontal: edgePadding,
            },
          ]}
        >
          <ViewShot
            ref={fieldRef}
            collapsable={false}
            onLayout={() => requestAnimationFrame(measureBoard)}
            style={[styles.boardFrame, { width: boardWidth, height: boardHeight }]}
            options={{ format: "png", quality: 1 }}
          >
            <TacticalSurface sportName={selectedSport} accent={sport.accent} />

            {shareWatermarkVisible && (
              <View pointerEvents="none" style={styles.shareWatermark}>
                <Image source={APP_LOGO} resizeMode="contain" style={styles.watermarkLogo} />
                <View style={styles.watermarkCopy}>
                  <Text style={styles.watermarkTitle}>TeamUp</Text>
                  <Text style={styles.watermarkSubtitle}>Lineup board</Text>
                </View>
              </View>
            )}

            {players.map((player, index) => {
              const position = positions[index] || { x: 0.5, y: 0.5 };
              const absolute = toAbsolute(position);
              const panValue = animations[index];
              const isActive = activePlayerId === player.id;
              const translateTransform = panValue
                ? panValue.getTranslateTransform()
                : [{ translateX: absolute.left }, { translateY: absolute.top }];

              return (
                <PanGestureHandler
                  key={player.id}
                  minDist={1}
                  maxPointers={1}
                  shouldCancelWhenOutside={false}
                  onGestureEvent={(event) => movePlayerWithTouch(event, index)}
                  onHandlerStateChange={(event) => onHandlerStateChange(event, index)}
                >
                  <Animated.View
                    renderToHardwareTextureAndroid={isActive}
                    shouldRasterizeIOS={isActive}
                    style={[
                      styles.playerWrap,
                      isActive && styles.playerWrapActive,
                      {
                        width: playerMetrics.width,
                        minHeight: playerMetrics.height,
                        zIndex: isActive ? 40 : index + 1,
                        elevation: isActive ? 12 : 3,
                        transform: [...translateTransform, { scale: isActive ? 1.04 : 1 }],
                      },
                    ]}
                  >
                    <Player player={player} accent={sport.accent} size={playerSize} />
                  </Animated.View>
                </PanGestureHandler>
              );
            })}
          </ViewShot>
        </View>

        <View style={[styles.topShell, { top: topOverlay, paddingHorizontal: edgePadding }]} pointerEvents="box-none">
          <View style={styles.topBar}>
            <View style={styles.topMainRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Back"
                hitSlop={spacing.xs}
                onPress={() => navigation.goBack()}
                style={({ pressed }) => [styles.roundButton, pressed && pressedStyle]}
              >
                <Ionicons name="chevron-back" size={24} color={colors.text} />
              </Pressable>
              <View style={styles.topCopy}>
                {editingLineupName ? (
                  <TextInput
                    accessibilityLabel="Lineup name"
                    autoFocus
                    style={styles.topTitleInput}
                    value={lineupName}
                    onChangeText={setLineupName}
                    onBlur={finishLineupNameEditing}
                    onSubmitEditing={finishLineupNameEditing}
                    returnKeyType="done"
                    placeholder="Lineup name"
                    placeholderTextColor={colors.muted}
                  />
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Edit lineup name"
                    hitSlop={spacing.xs}
                    onPress={() => setEditingLineupName(true)}
                    style={({ pressed }) => [styles.titleButton, pressed && pressedStyle]}
                  >
                    <Text style={styles.topTitle} numberOfLines={1}>{lineupName || selectedSport}</Text>
                    <Ionicons name="create-outline" size={16} color={colors.mutedStrong} />
                  </Pressable>
                )}
                <Text style={styles.topMeta} numberOfLines={1}>{formationName} - {players.length} players - {matchDate}</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Reset formation"
                hitSlop={spacing.xs}
                onPress={resetFormation}
                style={({ pressed }) => [styles.roundButton, pressed && pressedStyle]}
              >
                <Ionicons name="refresh" size={21} color={colors.text} />
              </Pressable>
            </View>

            {!!teams.length && (
              <View style={styles.teamStrip}>
                {teams.map((team) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Open ${team.name} roster`}
                    hitSlop={spacing.xxs}
                    key={team.id}
                    onPress={() => {
                      setActionMenuOpen(false);
                      setSelectedTeamId(team.id);
                    }}
                    style={({ pressed }) => [styles.teamPill, pressed && pressedStyle]}
                  >
                    <Text style={styles.teamPillText} numberOfLines={1}>{team.name}</Text>
                    <Text style={styles.teamPillMeta}>{team.players.length} players</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        </View>

        {!players.length && (
          <View style={styles.noPlayers}>
            <Text style={styles.noPlayersTitle}>No players on board</Text>
            <ActionButton title="Back to Builder" icon="arrow-back" onPress={() => navigation.goBack()} />
          </View>
        )}

        {panelOpen && (
          <View style={styles.overlayLayer}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close field panel"
              onPress={closeOverlayPanel}
              style={styles.detailsBackdrop}
            />

            <View
              pointerEvents="box-none"
              style={[
                styles.panelShell,
                {
                  paddingHorizontal: edgePadding,
                  paddingBottom: actionDockHeight + spacing.sm,
                },
              ]}
            >
              {!!selectedTeam && (
                <View style={[styles.detailsPanel, { maxHeight: expandedSheetMaxHeight }]}>
                  <View style={styles.detailsHeader}>
                    <View style={styles.sheetTitleWrap}>
                      <Text style={styles.sheetTitle} numberOfLines={1}>Team roster</Text>
                      <Text style={styles.sheetSubtitle} numberOfLines={1}>{selectedTeam.players.length} players</Text>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Close team roster"
                      hitSlop={spacing.xs}
                      onPress={closeOverlayPanel}
                      style={({ pressed }) => [styles.closeDetailsButton, pressed && pressedStyle]}
                    >
                      <Ionicons name="close" size={20} color={colors.text} />
                    </Pressable>
                  </View>

                  <TextInput
                    accessibilityLabel="Team name"
                    style={styles.nameInput}
                    placeholder="Team name"
                    placeholderTextColor={colors.muted}
                    value={selectedTeam.name}
                    onChangeText={(nextName) => updateTeamName(selectedTeam.id, nextName)}
                    returnKeyType="done"
                  />

                  <ScrollView
                    style={[styles.rosterScroll, { maxHeight: expandedSheetMaxHeight - 170 }]}
                    contentContainerStyle={styles.rosterList}
                    showsVerticalScrollIndicator={false}
                  >
                    {selectedTeam.players.map((player, index) => (
                      <View key={player.id || `${selectedTeam.id}-${index}`} style={styles.rosterRow}>
                        <View style={styles.rosterNumber}>
                          <Text style={styles.rosterNumberText}>{player.jersey || index + 1}</Text>
                        </View>
                        <View style={styles.rosterCopy}>
                          <Text style={styles.rosterName} numberOfLines={1}>{player.name}</Text>
                          <Text style={styles.rosterMeta} numberOfLines={1}>{player.position || `Skill ${player.skill}`}</Text>
                        </View>
                      </View>
                    ))}
                  </ScrollView>
                </View>
              )}
            </View>
          </View>
        )}

        {actionMenuOpen && !panelOpen && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close lineup actions"
            onPress={() => setActionMenuOpen(false)}
            style={styles.actionMenuBackdrop}
          />
        )}

        <View
          pointerEvents="box-none"
          style={[
            styles.floatingActionsShell,
            {
              right: edgePadding,
              bottom: Math.max(insets.bottom + spacing.md, spacing.lg),
            },
          ]}
        >
          <Animated.View
            pointerEvents={actionMenuOpen ? "auto" : "none"}
            style={[
              styles.floatingActionMenu,
              {
                opacity: actionMenuProgress,
                transform: [{ translateY: actionMenuTranslateY }, { scale: actionMenuScale }],
              },
            ]}
          >
            <Pressable
                accessibilityRole="button"
                accessibilityLabel="Save lineup"
                accessibilityState={{ disabled: !players.length, busy: saving }}
                disabled={!players.length || saving}
                onPress={saveFromMenu}
                style={({ pressed }) => [
                  styles.floatingActionItem,
                  (!players.length || saving) && styles.floatingActionItemDisabled,
                  pressed && players.length && !saving && pressedStyle,
                ]}
              >
                {saving ? (
                  <ActivityIndicator color={colors.text} size="small" />
                ) : (
                  <Ionicons name="save-outline" size={18} color={colors.text} />
                )}
                <Text style={styles.floatingActionText}>Save</Text>
              </Pressable>
            <Pressable
                accessibilityRole="button"
                accessibilityLabel="Share lineup"
                accessibilityState={{ disabled: !players.length, busy: sharing }}
                disabled={!players.length || sharing}
                onPress={shareFromMenu}
                style={({ pressed }) => [
                  styles.floatingActionItem,
                  (!players.length || sharing) && styles.floatingActionItemDisabled,
                  pressed && players.length && !sharing && pressedStyle,
                ]}
              >
                {sharing ? (
                  <ActivityIndicator color={colors.text} size="small" />
                ) : (
                  <Ionicons name="share-outline" size={18} color={colors.text} />
                )}
                <Text style={styles.floatingActionText}>Share</Text>
              </Pressable>
          </Animated.View>
          <Animated.View style={[styles.floatingActionButtonAnchor, { transform: [{ scale: actionButtonScale }] }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={actionMenuOpen ? "Close lineup actions" : "Open lineup actions"}
              accessibilityState={{ expanded: actionMenuOpen }}
              onPress={toggleActionMenu}
              style={({ pressed }) => [styles.floatingActionButton, pressed && styles.floatingActionButtonPressed]}
            >
              <Animated.View style={{ transform: [{ rotate: actionIconRotate }] }}>
                <Ionicons name={actionMenuOpen ? "close" : "ellipsis-horizontal"} size={24} color={colors.ink} />
              </Animated.View>
            </Pressable>
          </Animated.View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

export default Field;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  boardArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  boardStage: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  boardFrame: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.overlayBorder,
    ...shadows.card,
  },
  shareWatermark: {
    position: "absolute",
    right: spacing.sm,
    bottom: spacing.sm,
    zIndex: 90,
    minHeight: 38,
    borderRadius: radii.sm,
    backgroundColor: "rgba(8,13,20,0.78)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.22)",
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  watermarkLogo: {
    width: 26,
    height: 26,
    borderRadius: radii.xs,
  },
  watermarkCopy: {
    minWidth: 0,
  },
  watermarkTitle: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "900",
  },
  watermarkSubtitle: {
    color: colors.mutedStrong,
    fontSize: 9,
    fontWeight: "800",
    marginTop: 1,
  },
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
    backgroundColor: colors.whiteSoft,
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
  playerWrap: {
    position: "absolute",
    left: 0,
    top: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  playerWrapActive: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
  },
  topShell: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 20,
  },
  topBar: {
    width: "100%",
    maxWidth: layout.maxWidth,
    borderRadius: radii.md,
    backgroundColor: colors.overlay,
    borderWidth: 1,
    borderColor: colors.overlayBorder,
    padding: spacing.sm,
    gap: spacing.sm,
    ...shadows.card,
  },
  topMainRow: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  roundButton: {
    width: 42,
    height: 42,
    borderRadius: radii.sm,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.overlaySoft,
  },
  topCopy: {
    flex: 1,
    minWidth: 0,
  },
  titleButton: {
    minHeight: 28,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  topTitleInput: {
    minHeight: 34,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.overlayBorder,
    backgroundColor: colors.overlaySoft,
    color: colors.text,
    paddingHorizontal: spacing.sm,
    fontSize: 17,
    fontWeight: "900",
  },
  topTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "900",
    flexShrink: 1,
  },
  topMeta: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 2,
  },
  teamStrip: {
    width: "100%",
    flexDirection: "row",
    gap: spacing.sm,
  },
  teamPill: {
    flex: 1,
    minHeight: 46,
    borderRadius: radii.sm,
    backgroundColor: colors.overlaySoft,
    borderWidth: 1,
    borderColor: colors.overlayBorder,
    paddingVertical: 7,
    paddingHorizontal: spacing.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  teamPillText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "900",
  },
  teamPillMeta: {
    color: colors.primary,
    fontSize: typography.tiny,
    fontWeight: "800",
    marginTop: 1,
  },
  noPlayers: {
    position: "absolute",
    left: spacing.md,
    right: spacing.md,
    top: "42%",
    maxWidth: 420,
    alignSelf: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.md,
    gap: spacing.md,
    zIndex: 25,
    ...shadows.card,
  },
  noPlayersTitle: {
    color: colors.text,
    fontSize: typography.subheading,
    fontWeight: "900",
    textAlign: "center",
  },
  overlayLayer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 30,
  },
  detailsBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.16)",
  },
  panelShell: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
  },
  actionMenuBackdrop: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 32,
  },
  floatingActionsShell: {
    position: "absolute",
    alignItems: "flex-end",
    zIndex: 34,
  },
  floatingActionMenu: {
    alignItems: "flex-end",
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  floatingActionItem: {
    minWidth: 132,
    minHeight: 44,
    borderRadius: radii.sm,
    backgroundColor: colors.overlay,
    borderWidth: 1,
    borderColor: colors.overlayBorder,
    paddingHorizontal: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
    gap: spacing.sm,
    ...shadows.subtle,
  },
  floatingActionItemDisabled: {
    opacity: 0.45,
  },
  floatingActionText: {
    color: colors.text,
    fontSize: typography.body,
    fontWeight: "900",
  },
  floatingActionButtonAnchor: {
    width: 58,
    height: 58,
  },
  floatingActionButton: {
    width: 58,
    height: 58,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.34)",
    ...shadows.card,
  },
  floatingActionButtonPressed: {
    opacity: 0.9,
  },
  detailsPanel: {
    width: "100%",
    maxWidth: layout.maxWidth,
    borderRadius: radii.md,
    backgroundColor: colors.overlay,
    borderWidth: 1,
    borderColor: colors.overlayBorder,
    padding: spacing.md,
    gap: spacing.sm,
    ...shadows.card,
  },
  detailsHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  sheetTitleWrap: {
    flex: 1,
    minWidth: 0,
  },
  sheetTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "900",
  },
  sheetSubtitle: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 2,
  },
  closeDetailsButton: {
    width: 40,
    height: 40,
    borderRadius: radii.sm,
    backgroundColor: colors.overlaySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  detailsScroll: {
    flexGrow: 0,
  },
  detailsContent: {
    gap: spacing.sm,
    paddingBottom: spacing.sm,
  },
  nameInput: {
    minHeight: 50,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.text,
    paddingHorizontal: spacing.md,
    fontSize: 16,
    fontWeight: "800",
  },
  inputRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  inputRowStacked: {
    flexDirection: "column",
  },
  metaInput: {
    flex: 1,
    minHeight: 46,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.text,
    paddingHorizontal: spacing.md,
    fontSize: typography.body,
  },
  actionRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  actionRowStacked: {
    flexDirection: "column",
  },
  actionButton: {
    flex: 1,
  },
});
