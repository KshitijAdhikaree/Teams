import React, { useEffect, useLayoutEffect, useRef } from "react";
import {
  Animated,
  Easing,
  BackHandler,
  PanResponder,
  Pressable,
  Platform,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Svg, { Defs, LinearGradient, Path, Stop } from "react-native-svg";
import { Icon, T, Tap, useUI } from "../components/Kit";
import { CardColor, CardRim, Medallion } from "../components/CardFinish";
import SportTexture from "../components/SportTexture";
import { sportFinishes } from "../utils/sportTheme";
import { SPORTS } from "../utils/sports";

import {
  DeckControls,
  RemoveFavoriteDialog,
  useDeckEditing,
} from "./DeckEditing";

const hintKey = "@TeamUp/sportRollHint.v1";
const web = Platform.OS === "web";
const addCard = { name: "Add a sport", icon: "plus" };
const finishes = {
  [addCard.name]: ["#F1F4FA", "#292C33", "#030405"],
  ...sportFinishes,
};

function PlusTexture({ id, height }) {
  const shape = "M43 5H77V43H115V77H77V115H43V77H5V43H43Z";
  return (
    <View
      style={{
        position: "absolute",
        right: -12,
        width: "34%",
        maxWidth: height,
        height,
      }}
    >
      <Svg width="100%" height="100%" viewBox="0 0 120 130">
        <Defs>
          <LinearGradient id={id + "metal"} x1="0%" y1="0%" x2="80%" y2="100%">
            <Stop offset="0" stopColor="#DBE0E9" />
            <Stop offset="0.43" stopColor="#666D78" />
            <Stop offset="0.46" stopColor="#434852" />
            <Stop offset="1" stopColor="#15171A" />
          </LinearGradient>
        </Defs>
        <Path
          d={shape}
          transform="translate(4 10) rotate(14 60 60)"
          fill="#020305"
        />
        <Path
          d={shape}
          transform="translate(2 6) rotate(14 60 60)"
          fill="#30343C"
          stroke="#555B64"
        />
        <Path
          d={shape}
          transform="rotate(14 60 60)"
          fill={"url(#" + id + "metal)"}
          stroke="#C9CED780"
          strokeWidth="1.5"
        />
      </Svg>
    </View>
  );
}

const listTop = 4;
export const faceInset = 22;

function SpreadCard({
  item,
  index,
  count,
  order,
  spread,
  height,
  step,
  onPick,
  editing,
  selected,
  holdStyle,
  depth,
  gathering,
  gather,
  deckTop,
}) {
  const still = useRef(new Animated.Value(0)).current;
  const { motionOff } = useUI();
  const row = order - 1;
  const { preview, offset } = editing;
  const lifted = preview?.from === row;
  const { returning, slide } = editing;
  const leaving = returning?.row === row;
  const returningShift =
    returning && row >= returning.row
      ? Animated.multiply(slide, step * (leaving ? returning.distance : -1))
      : null;
  const shift = useRef(new Animated.Value(0)).current;
  const destination = !preview
    ? 0
    : row > preview.from && row <= preview.to
      ? -step
      : row < preview.from && row >= preview.to
        ? step
        : 0;
  useLayoutEffect(() => {
    if (!preview || motionOff) return void shift.setValue(destination);
    const animation = Animated.timing(shift, {
      toValue: destination,
      duration: 145,
      useNativeDriver: false,
    });
    animation.start();
    return () => animation.stop();
  }, [destination, !!preview, motionOff, shift]);
  const start = row * 0.04;
  const travel = spread.interpolate({
    inputRange: [start, 0.64 + start],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });
  const move = (from, to) =>
    travel.interpolate({ inputRange: [0, 1], outputRange: [from, to] });
  const origin = selected
    ? order === count
      ? deckTop
      : Animated.multiply(spread, listTop - faceInset + step * row)
    : move(0, listTop - faceInset + step * row);
  // Start with the same perspective and shading as the stacked faces.
  const reveal = move(-Math.min(depth, 3), 0);
  const controlsOpacity = spread.interpolate({
    inputRange: [0.54 + start, 0.82 + start * 0.5],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });
  // Freeze the open layout and draw every card toward its new deck slot.
  // The selected card keeps its size and sits above all the others throughout.
  if (gathering) {
    const rank = (index - gathering.target + count) % count;
    const remaining = Animated.subtract(1, gather);
    // Bring the other cards together behind the chosen one before dimming
    // their artwork. All positions share the same scroll compensation.
    const targetY = listTop - faceInset + step * gathering.row;
    const tuck = gather.interpolate({
      inputRange: [0, 0.45, 0.8, 1],
      outputRange: [0, 0.18, 0.16, 0],
    });
    const inset = gather.interpolate({
      inputRange: [0, 0.68, 0.94, 1],
      outputRange: [0, -0.04, -Math.min(rank, 3) * 0.7, -Math.min(rank, 3)],
    });
    return (
      <Animated.View
        pointerEvents="none"
        style={{
          position: "absolute",
          width: "100%",
          height,
          zIndex: count - rank,
          top: Animated.add(
            Animated.multiply(origin, remaining),
            Animated.multiply(Animated.subtract(targetY, origin), tuck),
          ),
          transform: [
            {
              scale: gather.interpolate({
                inputRange: [0, 0.4, 1],
                outputRange: [1, rank === 0 ? 1.025 : 1, 1],
              }),
            },
          ],
        }}
      >
        <Face
          item={item}
          height={height}
          delta={0}
          progress={rank === 0 ? still : inset}
          expanded={rank !== 0}
        />
      </Animated.View>
    );
  }
  return (
    <Animated.View
      style={{
        position: "absolute",
        zIndex:
          lifted || leaving ? count + 2 : selected ? count + 1 : count - order,
        top: Animated.add(faceInset, origin),
        width: "100%",
        height: height - faceInset,
        transform: [
          { translateY: returningShift || (lifted ? offset : shift) },
          ...(selected ? holdStyle : []),
          {
            scale: leaving
              ? slide.interpolate({
                  inputRange: [0, 0.6, 1],
                  outputRange: [1, 0.96, 1],
                })
              : lifted && !motionOff
                ? 1.02
                : 1,
          },
          {
            rotateZ: selected
              ? "0deg"
              : travel.interpolate({
                  inputRange: [0, 0.45, 1],
                  outputRange: [
                    "0deg",
                    order % 2 ? "-1.2deg" : "1.2deg",
                    "0deg",
                  ],
                }),
          },
        ],
      }}
    >
      <Tap
        accessibilityLabel={item.name}
        accessibilityState={{ selected }}
        onPress={() => onPick(item.name)}
        style={{ flex: 1 }}
      >
        <Face
          item={item}
          height={height}
          delta={0}
          progress={selected ? still : reveal}
          expanded
        />
        {selected && !leaving && (
          <Animated.View
            style={[styles.foldHint, { opacity: controlsOpacity }]}
          >
            <Icon name="check" color="white" size={16} />
          </Animated.View>
        )}
      </Tap>
      {!leaving && (
        <Animated.View
          pointerEvents="box-none"
          style={[StyleSheet.absoluteFill, { opacity: controlsOpacity }]}
        >
          <DeckControls
            editing={editing}
            row={row}
            count={count}
            name={item.name}
          />
        </Animated.View>
      )}
    </Animated.View>
  );
}

function Face({
  item,
  height,
  progress,
  delta,
  expanded = false,
  flying = false,
  pickerOpen,
  candidate = false,
}) {
  const { wide } = useUI();
  const compact = useWindowDimensions().width < 390;
  const colors = finishes[item.name] || finishes.Football;
  const [accent, , base] = colors;
  const depth = Animated.subtract(delta, progress);
  const curve = (inputRange, outputRange) =>
    depth.interpolate({ inputRange, outputRange, extrapolate: "clamp" });
  const active = delta === 0;
  // SVG paint references are document-wide on web. Never share a sport's
  // gradient with the add card, even while the deck is changing order.
  const gradient =
    (flying ? "flightCard" : "sportCard") +
    (item === addCard ? "Add" : item.name);
  return (
    <Animated.View
      pointerEvents="none"
      aria-hidden={!active}
      accessibilityElementsHidden={!active}
      importantForAccessibility={active ? "auto" : "no-hide-descendants"}
      style={{
        position: "absolute",
        bottom: 0,
        width: "100%",
        height: height - faceInset,
        borderRadius: 21,
        overflow: "hidden",
        opacity: curve([0, 1, 2, 3], [1, 0.95, 0.84, 0]),
        transform: [
          {
            translateY: curve(
              [-100, 0, 1, 2, 3],
              [height * 100, 0, -16, -31, -36],
            ),
          },
          { perspective: 950 },
          {
            scaleX: curve(
              [-1, -0.2, 0, 1, 2, 3],
              [0.98, 1.015, 1, 0.89, 0.79, 0.72],
            ),
          },
          { scaleY: curve([0, 1, 2, 3], [1, 0.92, 0.85, 0.8]) },
          {
            rotateX: curve(
              [-1, -0.25, 0, 1, 2],
              ["-22deg", "-7deg", "0deg", "-8deg", "-12deg"],
            ),
          },
          { rotateZ: curve([-1, 0], ["-3.5deg", "0deg"]) },
        ],
      }}
    >
      <CardColor colors={colors} gradient={gradient} />
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { opacity: curve([0.25, 0.92], [1, 0]) },
        ]}
      >
        {item === addCard ? (
          <PlusTexture id={gradient} height={height - faceInset} />
        ) : (
          <SportTexture
            sport={item.name}
            id={gradient}
            height={height - faceInset}
          />
        )}
      </Animated.View>
      <Animated.View
        style={[
          styles.reflection,
          {
            transform: [
              { translateY: curve([-1, 0, 1], [-height, 0, height]) },
              { rotate: "-12deg" },
            ],
          },
        ]}
      />
      <Animated.View
        style={{
          flex: 1,
          flexDirection: "row",
          alignItems: "center",
          paddingLeft: wide ? 34 : compact ? 12 : 18,
          paddingRight: 14,
          gap: wide ? 22 : compact ? 9 : 14,
          opacity: curve([0.32, 0.84], [1, 0]),
        }}
      >
        <Medallion colors={colors} small={height - faceInset < 94}>
          <Icon
            name={item.icon}
            size={height - faceInset < 94 ? 28 : wide ? 52 : compact ? 32 : 40}
            color={base}
          />
        </Medallion>
        <View style={{ gap: 3, flex: 1 }}>
          {((item === addCard && pickerOpen !== undefined) || candidate) && (
            <T bold color={accent} size={11} style={{ letterSpacing: 1.5 }}>
              {item === addCard ? "FAVORITES" : "ADD TO FAVORITES"}
            </T>
          )}
          <T
            bold
            color="white"
            size={wide ? 37 : compact ? 22 : 26}
            style={styles.title}
            accessibilityLiveRegion="polite"
          >
            {item.name}
          </T>
          {item === addCard && pickerOpen !== undefined && (
            <T color="#D2D6DE" size={14}>
              {pickerOpen ? "Tap to collapse" : "Tap to choose"}
            </T>
          )}
        </View>
      </Animated.View>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: "#05121B",
            opacity: curve([0, 0.7, 1, 2], [0, 0.16, 0.26, 0.36]),
          },
        ]}
      />
      <CardRim accent={accent} />
      {!expanded && (
        <Animated.View
          style={[styles.grip, { opacity: curve([-0.8, 0, 1], [0, 1, 0]) }]}
        />
      )}
    </Animated.View>
  );
}

// Keep the card outside the scroll view from grab through release.
export function FlyingCard({ flight }) {
  const { setFlight } = useUI();
  const { height: viewport } = useWindowDimensions();
  const { x, y, width, height, start, speed, deckProgress } = flight;
  const exitProgress = useRef(new Animated.Value(start)).current;
  const progress = flight.dragging ? deckProgress : exitProgress;
  useLayoutEffect(() => {
    if (flight.dragging) return;
    const clearance = width * 0.06 + 24;
    const exit = viewport - y + clearance;
    const distance = Math.max(0, exit - start * height);
    // Keep a fast flick visible for several frames, even on a short screen.
    const duration = Math.max(
      350,
      Math.min(560, distance / (0.92 + Math.min(speed, 2) * 0.42)),
    );
    deckProgress.setValue(Math.min(1, start) - 1);
    const slope = Math.min(1.8, (speed * duration) / Math.max(1, distance));
    const exitAnimation = Animated.timing(progress, {
      toValue: exit / height,
      duration,
      easing: Easing.bezier(0.3, slope * 0.3, 0.62, 0.53),
      useNativeDriver: !web,
    });
    // Lift the exposed card on the same frame as the throw. Let a new drag
    // interrupt the lift without freezing the card already in flight.
    const lift = Animated.timing(deckProgress, {
      toValue: 0,
      duration: Math.min(340, duration),
      easing: Easing.bezier(0.18, 0.55, 0.28, 1),
      useNativeDriver: !web,
    });
    const fade = Animated.timing(flight.fade, {
      toValue: 0,
      duration: Math.min(440, duration),
      easing: Easing.inOut(Easing.sin),
      useNativeDriver: !web,
    });
    const animation = Animated.parallel([exitAnimation, lift, fade], {
      stopTogether: false,
    });
    animation.start(({ finished }) => {
      if (finished)
        setFlight((current) => (current === flight ? null : current));
    });
    return () => animation.stop();
  }, [flight, viewport, progress, deckProgress, setFlight]);
  return (
    <View
      pointerEvents="none"
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        position: "absolute",
        left: x,
        top: y,
        width,
        height,
        zIndex: 100,
      }}
    >
      <Face {...flight} flying progress={progress} delta={0} />
    </View>
  );
}

function AddSports({
  height,
  choose,
  rows,
  moving,
  setMoving,
  returning,
  slide,
  hidden = false,
}) {
  const { options, scroll, motionOff, busy, deckOpen } = useUI();
  const remaining = SPORTS.filter(
    (item) => !options.favorites.includes(item.name),
  );
  const { scrollY, setDeckOpen } = useUI();
  const initiallyOpen = deckOpen && !rows.length;
  const [open, setOpen] = React.useState(initiallyOpen);
  const [mounted, setMounted] = React.useState(initiallyOpen);
  const lift = useRef(new Animated.Value(0)).current;
  const movingIndex = remaining.findIndex((item) => item.name === moving);
  const transferring = movingIndex >= 0;
  const progress = useRef(new Animated.Value(0)).current;
  const still = useRef(new Animated.Value(0)).current;
  const step = height + 12;
  const offset = rows.length * step;

  // The selected card takes the plus card's slot. Only the intervening
  // cards move down, so the choices below the selection stay in place.
  useLayoutEffect(() => {
    if (!transferring) {
      lift.setValue(0);
      return;
    }
    progress.stopAnimation();
    progress.setValue(1);
    const start = scrollY.current;
    const listener = lift.addListener(({ value }) => {
      scroll.current?.scrollTo({
        y: start + (offset - start) * value,
        animated: false,
      });
    });
    const animation = Animated.timing(lift, {
      toValue: 1,
      duration: motionOff ? 0 : 430 + movingIndex * 38,
      easing: Easing.bezier(0.25, 0.08, 0.22, 1),
      useNativeDriver: false,
    });
    animation.start(({ finished }) => {
      if (!finished) return;
      choose(
        moving,
        rows.map((item) => item.name),
      ).finally(() => setMoving(null));
    });
    return () => {
      lift.removeListener(listener);
      animation.stop();
    };
  }, [moving, transferring, motionOff]);

  useLayoutEffect(() => {
    if (!mounted) return;
    const animation = Animated.timing(progress, {
      toValue: open ? 1 : 0,
      duration: motionOff
        ? 0
        : returning
          ? 260
          : open
            ? 380 + remaining.length * 42
            : 290,
      easing: Easing.bezier(0.2, 0.65, 0.3, 1),
      useNativeDriver: false,
    });
    animation.start(({ finished }) => {
      if (finished && !open) setMounted(false);
    });
    return () => animation.stop();
  }, [open, mounted, motionOff, remaining.length, progress, returning]);

  const revealTimer = useRef(null);
  useLayoutEffect(() => {
    if (!returning) return;
    clearTimeout(revealTimer.current);
    setOpen(true);
    setMounted(true);
  }, [returning]);
  useEffect(() => {
    if (!open || !offset || returning) return;
    // Wait for the first cards to extend the scrollable area.
    revealTimer.current = setTimeout(
      () => {
        scroll.current?.scrollTo({ y: offset, animated: !motionOff });
      },
      motionOff ? 0 : 170,
    );
    return () => clearTimeout(revealTimer.current);
  }, [open, motionOff, scroll]);

  return (
    <View>
      <Animated.View
        style={{
          transform: [
            {
              translateY: returning
                ? Animated.multiply(slide, -step)
                : Animated.multiply(lift, step),
            },
          ],
        }}
      >
        <Tap
          accessibilityLabel="Add a sport"
          accessibilityState={{ expanded: open }}
          onPress={() => {
            if (busy) return;
            if (!deckOpen) return setDeckOpen(true);
            setMounted(true);
            setOpen(!open);
          }}
          style={{ height }}
        >
          <Face
            item={addCard}
            height={height + faceInset}
            progress={still}
            delta={0}
            expanded
            pickerOpen={deckOpen ? open : undefined}
          />
        </Tap>
      </Animated.View>
      {mounted && !hidden && (
        <Animated.View
          pointerEvents={open ? "auto" : "none"}
          style={{
            height: Animated.multiply(progress, remaining.length * step),
            overflow: transferring || returning ? "visible" : "hidden",
          }}
        >
          {remaining.map((item, i) => {
            const delay = i * 0.045;
            const drop = progress.interpolate({
              inputRange: [delay, 0.55 + delay],
              outputRange: [0, 1],
              extrapolate: "clamp",
            });
            return (
              <Animated.View
                key={item.name}
                style={{
                  position: "absolute",
                  width: "100%",
                  height,
                  zIndex:
                    i === movingIndex
                      ? remaining.length + 1
                      : remaining.length - i,
                  opacity: returning ? drop : 1,
                  top: returning
                    ? 12 + i * step
                    : drop.interpolate({
                        inputRange: [0, 1],
                        outputRange: [-height, 12 + i * step],
                      }),
                  transform: [
                    {
                      translateY:
                        returning && i < returning.slot
                          ? Animated.multiply(slide, -step)
                          : Animated.multiply(
                              lift,
                              i === movingIndex
                                ? -(i + 1) * step
                                : i < movingIndex
                                  ? step
                                  : 0,
                            ),
                    },
                    {
                      scale:
                        i === movingIndex
                          ? lift.interpolate({
                              inputRange: [0, 0.4, 1],
                              outputRange: [1, 0.96, 1],
                            })
                          : drop.interpolate({
                              inputRange: [0, 1],
                              outputRange: [0.93, 1],
                            }),
                    },
                  ],
                }}
              >
                <Tap
                  accessibilityLabel={"Add " + item.name + " to favorites"}
                  onPress={() => {
                    if (busy || moving) return;
                    clearTimeout(revealTimer.current);
                    setMoving(item.name);
                  }}
                  style={{ height }}
                >
                  <Face
                    item={item}
                    height={height + faceInset}
                    progress={still}
                    delta={0}
                    expanded
                    candidate
                  />
                </Tap>
              </Animated.View>
            );
          })}
        </Animated.View>
      )}
    </View>
  );
}

export default function SportCarousel({ choose, height, headingSpace }) {
  const { sport: savedSport, revealingSport, options, busy, error, deckOpen } = useUI();
  const sport = revealingSport || savedSport;
  const sports = [...new Set(options.favorites)]
    .map((name) => SPORTS.find((item) => item.name === name))
    .filter(Boolean);
  const active = sports.find((item) => item.name === sport);
  const first = sports[0]?.name;

  useEffect(() => {
    if (first && !active && !busy && !error) choose(first);
  }, [first, active, busy, error]);

  if (first && !active && !deckOpen) {
    return (
      <Tap onPress={() => choose(first)}>
        <T>Open {first}</T>
      </Tap>
    );
  }
  if (sports.length || deckOpen) {
    return (
      <FavoriteDeck
        sport={active?.name || first}
        sports={sports}
        choose={choose}
        headingSpace={headingSpace}
        height={(deckOpen ? Math.max(height, 112) : height) + faceInset}
      />
    );
  }
  return <AddSports height={height} rows={sports} />;
}

function FavoriteDeck({ sport, sports, choose, height, headingSpace }) {
  const {
    deckOpen: showAll,
    setDeckOpen: setShowAll,
    collapseDeck,
    options,
    busy,
    motionOff,
    scroll,
    scrollY,
    setFlight,
    draggingCard,
  } = useUI();
  const single = sports.length === 1;
  const [confirmation, setConfirmation] = React.useState(null);
  const { height: viewport } = useWindowDimensions();
  const [removal, setRemoval] = React.useState(null);
  const slide = useRef(new Animated.Value(0)).current;
  const returning =
    removal && options.favorites.includes(removal.name) ? removal : null;
  const canAdd = sports.length < SPORTS.length || !!returning;
  const progress = useRef(new Animated.Value(0)).current;
  // Only the underlying cards stop after advancing one slot.
  const revealProgress = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
    extrapolateRight: "clamp",
  });
  const spread = useRef(new Animated.Value(showAll ? 1 : 0)).current;
  const hold = useRef(new Animated.Value(0)).current;
  const holdStyle = [
    { translateY: Animated.multiply(hold, 3) },
    {
      scale: hold.interpolate({ inputRange: [0, 1], outputRange: [1, 0.965] }),
    },
  ];
  function pressCard(pressed) {
    if (motionOff || busy || pending.current) return;
    Animated.timing(hold, {
      toValue: pressed ? 1 : 0,
      duration: pressed ? 420 : 180,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }
  const [moving, setMoving] = React.useState(null);
  const [gathering, setGathering] = React.useState(null);
  const gather = useRef(new Animated.Value(0)).current;
  const closing = useRef(false);
  const step = height - faceInset + 12;
  const index = sports.findIndex((s) => s.name === sport);
  const originIndex = gathering?.origin ?? index;
  const rows = options.customFavoriteOrder
    ? sports
    : [...sports.slice(originIndex + 1), ...sports.slice(0, originIndex + 1)];
  const editing = {
    ...useDeckEditing(rows, step),
    requestRemoval: setConfirmation,
    returning,
    slide,
  };

  function confirmRemoval() {
    setConfirmation(null);
    if (busy || moving || removal || editing.preview) return;
    const row = rows.findIndex((item) => item.name === confirmation);
    if (row < 0) return;
    // Insert the returning sport in its original catalog position.
    const slot = SPORTS.filter(
      (item) =>
        !options.favorites.includes(item.name) || item.name === confirmation,
    ).findIndex((item) => item.name === confirmation);
    slide.setValue(0);
    setRemoval({
      name: confirmation,
      row,
      slot,
      distance: rows.length + slot - row,
    });
  }

  useLayoutEffect(() => {
    if (!returning) return;
    const start = scrollY.current;
    // Keep the plus card visible unless the destination is farther than
    // one screen away. Leave space for the header and safe area.
    const visibleRows = Math.max(1, Math.floor((viewport - 120) / step));
    const targetRow = returning.row + returning.distance;
    const destination =
      Math.max(targetRow - returning.slot - 1, targetRow - visibleRows + 1) *
      step;
    const listener = slide.addListener(({ value }) => {
      scroll.current?.scrollTo({
        y: start + (destination - start) * value,
        animated: false,
      });
    });
    const animation = Animated.timing(slide, {
      toValue: 1,
      duration: motionOff ? 0 : 430 + (returning.distance - 1) * 38,
      easing: Easing.bezier(0.25, 0.08, 0.22, 1),
      useNativeDriver: false,
    });
    animation.start(({ finished }) => {
      if (finished)
        Promise.resolve(editing.remove(returning.name)).finally(() =>
          setRemoval(null),
        );
    });
    return () => {
      slide.removeListener(listener);
      animation.stop();
    };
  }, [returning, motionOff, step, slide, scroll, scrollY, viewport]);
  const travel = listTop - faceInset + step * (sports.length - 1);
  const deckTop = spread.interpolate({
    inputRange: [0, 0.32, 0.56, 1],
    outputRange: [
      0,
      Math.min(travel * 0.32, listTop - faceInset + step),
      Math.min(travel * 0.56, step * 3.7),
      travel,
    ],
  });
  const addReveal = spread.interpolate({
    inputRange: [0.56, 1],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });
  const listBottom = canAdd
    ? Animated.add(deckTop, Animated.multiply(addReveal, step))
    : deckTop;
  const openingOffset = useRef(headingSpace);
  function openGallery() {
    if (busy || pending.current || showAll) return;
    begin();
    unlock();
    openingOffset.current = headingSpace - scrollY.current;
    scroll.current?.scrollTo({ y: 0, animated: false });
    progress.setValue(0);
    setShowAll(true);
  }
  useLayoutEffect(() => {
    if (!showAll) {
      spread.setValue(0);
      hold.setValue(0);
      return;
    }
    if (gathering) return;
    Animated.timing(hold, {
      toValue: 0,
      duration: motionOff ? 0 : 300,
      easing: Easing.out(Easing.back(1.35)),
      useNativeDriver: false,
    }).start();
    if (motionOff) spread.setValue(1);
    else
      Animated.timing(spread, {
        toValue: 1,
        duration: single ? 500 : 620 + Math.min(sports.length, 8) * 35,
        easing: Easing.bezier(0.28, 0.12, 0.32, 1),
        useNativeDriver: false,
      }).start();
  }, [showAll, motionOff, spread, gathering, single, hold]);

  function fold(name = sport) {
    if (
      closing.current ||
      busy ||
      moving ||
      removal ||
      confirmation ||
      editing.preview
    )
      return;
    if (!sports.length) return setShowAll(false);
    closing.current = true;
    spread.stopAnimation();
    gather.setValue(0);
    setGathering({
      origin: index,
      row: rows.findIndex((item) => item.name === name),
      target: sports.findIndex((item) => item.name === name),
      scroll: scrollY.current,
    });
    if (name !== sport) choose(name);
  }

  useLayoutEffect(() => {
    if (!gathering) return;
    // Match scroll travel to card travel so a selection far down the list
    // stays visible instead of being swept out of view by a separate scroll.
    const listener = gather.addListener(({ value }) => {
      scroll.current?.scrollTo({
        y: gathering.scroll * (1 - value),
        animated: false,
      });
    });
    const animation = Animated.timing(gather, {
      toValue: 1,
      duration: motionOff ? 0 : 570,
      easing: Easing.bezier(0.26, 0.08, 0.23, 1),
      useNativeDriver: false,
    });
    animation.start(({ finished }) => {
      if (!finished) return;
      scroll.current?.scrollTo({ y: 0, animated: false });
      closing.current = false;
      setShowAll(false);
      setGathering(null);
      spread.setValue(0);
    });
    return () => {
      gather.removeListener(listener);
      animation.stop();
    };
  }, [gathering, gather, spread, motionOff, scroll]);

  useLayoutEffect(() => {
    collapseDeck.current = () => fold();
    return () => {
      collapseDeck.current = null;
    };
  });

  useEffect(() => {
    if (!showAll) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      fold();
      return true;
    });
    return () => sub.remove();
  });
  const pending = useRef(null);
  const drag = useRef(0);
  const tracking = useRef(false);
  const dragFlight = useRef(null);
  const deck = useRef(null);
  const frame = useRef(null);
  function measureDeck() {
    deck.current?.measureInWindow((x, y, width) => {
      if (width > 0) frame.current = { x, y, width };
    });
  }
  const touched = useRef(false);
  const position = (delta) => (index + delta + sports.length) % sports.length;

  function settle() {
    const released = dragFlight.current;
    const clear = () => {
      if (released) setFlight((current) => current === released ? null : current);
    };
    if (motionOff || drag.current === 0) {
      progress.setValue(0);
      clear();
      return;
    }
    // Keep the preview mounted so its opacity follows the same return spring.
    Animated.spring(progress, {
      toValue: 0,
      stiffness: 250,
      damping: 26,
      mass: 0.85,
      overshootClamping: true,
      useNativeDriver: !web,
    }).start(clear);
  }

  useEffect(() => {
    if (motionOff || single) {
      progress.setValue(0);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const seen = await AsyncStorage.getItem(hintKey);
        if (seen || cancelled || touched.current) return;
        const turn = (toValue) =>
          Animated.timing(progress, {
            toValue,
            duration: 440,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: !web,
          });
        Animated.sequence([turn(0.16), turn(0)]).start();
        await AsyncStorage.setItem(hintKey, "1");
      } catch {
        // The picker also works without persistent storage.
      }
    }, 700);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      progress.stopAnimation();
    };
  }, [motionOff, progress, single]);

  // Release immediately. The overlay travels independently of roster loading.
  function select(advance, speed = 0) {
    if (single || busy || pending.current) return;
    if (!advance) {
      settle();
      drag.current = 0;
      return;
    }
    const name = sports[position(1)].name;
    const start = drag.current;
    drag.current = 0;
    pending.current = name;
    if (motionOff || !frame.current) {
      settle();
    } else {
      setFlight({
        ...frame.current,
        item: sports[index],
        next: name,
        height,
        speed,
        start,
        deckProgress: progress,
        // Continue the blend from the exact point where the finger lifted.
        fade: new Animated.Value(1 - Math.min(1, start)),
        id: Date.now(),
      });
    }
    choose(name).finally(() => {
      pending.current = null;
    });
  }

  function begin() {
    measureDeck();
    progress.stopAnimation();
    progress.setValue(0);
    if (!touched.current) {
      touched.current = true;
      AsyncStorage.setItem(hintKey, "1").catch(() => {});
    }
    if (!web) scroll.current?.setNativeProps({ scrollEnabled: false });
  }
  function unlock() {
    if (!web) scroll.current?.setNativeProps({ scrollEnabled: true });
  }
  useEffect(() => () => unlock(), [scroll]);

  function followFinger(dy) {
    drag.current = Math.max(0, dy / height);
    progress.setValue(drag.current);
  }

  // Mounting the floating card re-renders Home. Keep one responder so its
  // accumulated distance stays relative to the original touch.
  const gesture = useRef(null);
  gesture.current = {
    onMoveShouldSetPanResponderCapture: (_, { dx, dy }) =>
      !busy &&
      !pending.current &&
      Math.abs(dy) > 5 &&
      Math.abs(dy) > Math.abs(dx),
    onPanResponderGrant: () => {
      hold.setValue(0);
      begin();
      tracking.current = true;
      const floatCard = (x, y, width) => {
        if (!tracking.current || !width) return;
        frame.current = { x, y, width };
        const activeDrag = {
          x,
          y,
          width,
          height,
          item: sports[index],
          next: sports[position(1)].name,
          fade: progress.interpolate({
            inputRange: [0, 1],
            outputRange: [1, 0],
            extrapolate: "clamp",
          }),
          dragging: true,
          start: 0,
          deckProgress: progress,
          id: "drag",
        };
        dragFlight.current = activeDrag;
        setFlight(activeDrag);
      };
      // A quick gesture may end before a new native measurement arrives.
      if (frame.current) {
        const { x, y, width } = frame.current;
        floatCard(x, y, width);
      } else deck.current?.measureInWindow(floatCard);
    },
    onPanResponderMove: (_, { dy }) => followFinger(dy),
    onPanResponderRelease: (_, { dy, vy }) => {
      tracking.current = false;
      followFinger(dy);
      unlock();
      const speed = Number.isFinite(vy) ? Math.max(0, vy) : 0;
      const flick = dy > 10 && speed > 0.45;
      select(flick || dy > height * 0.24, speed);
    },
    onPanResponderTerminate: () => {
      tracking.current = false;
      unlock();
      select(false);
    },
  };
  const pan = React.useMemo(
    () =>
      PanResponder.create(
        Object.fromEntries(
          Object.keys(gesture.current).map((key) => [
            key,
            (...args) => gesture.current[key](...args),
          ]),
        ),
      ),
    [],
  );

  return (
    <Animated.View
      pointerEvents={moving || removal ? "none" : "auto"}
      style={{
        // Keep the drag above Home's action cards until FlyingCard takes over.
        zIndex: 1,
        overflow: "visible",
        marginTop: showAll
          ? Animated.multiply(
              gathering ? headingSpace : openingOffset.current,
              gathering ? gather : Animated.subtract(1, spread),
            )
          : 0,
        minHeight: Animated.add(
          height,
          gathering
            ? Animated.multiply(listBottom, Animated.subtract(1, gather))
            : listBottom,
        ),
      }}
      {...(web && {
        onKeyDown: (e) => {
          if (showAll && e.key === "Escape") fold();
        },
      })}
    >
      {confirmation && (
        <RemoveFavoriteDialog
          name={confirmation}
          cancel={() => setConfirmation(null)}
          confirm={confirmRemoval}
        />
      )}
      {showAll &&
        rows.map((item, i) => {
          const order = i + 1;
          const cardIndex = sports.indexOf(item);
          return (
            <SpreadCard
              key={item.name}
              item={item}
              index={cardIndex}
              editing={editing}
              selected={cardIndex === originIndex}
              depth={(cardIndex - originIndex + sports.length) % sports.length}
              holdStyle={holdStyle}
              gathering={gathering}
              gather={gather}
              deckTop={deckTop}
              count={sports.length}
              order={order}
              spread={spread}
              height={height}
              step={step}
              onPick={fold}
            />
          );
        })}
      {!showAll && (
        <Animated.View
          style={{
            position: "absolute",
            width: "100%",
            top: deckTop,
            height,
            transform: holdStyle,
            zIndex: sports.length,
          }}
        >
          <View
            ref={deck}
            collapsable={false}
            onLayout={measureDeck}
            {...(!showAll && !single && pan.panHandlers)}
            aria-hidden={showAll}
            importantForAccessibility={showAll ? "no-hide-descendants" : "auto"}
            accessible
            accessibilityRole={single ? "button" : "adjustable"}
            accessibilityLabel={single ? sport + " favorite" : "Sport"}
            accessibilityValue={{
              min: 1,
              max: sports.length,
              now: index + 1,
              text: sport + ", " + (index + 1) + " of " + sports.length,
            }}
            accessibilityHint={
              single
                ? "Hold to see favorites and add a sport"
                : "Swipe down for the next sport or hold to see favorites"
            }
            accessibilityActions={
              single
                ? [{ name: "activate", label: "Show favorites" }]
                : [
                    { name: "increment" },
                    { name: "decrement" },
                    { name: "activate", label: "Show favorites" },
                  ]
            }
            onAccessibilityAction={({ nativeEvent }) =>
              nativeEvent.actionName === "activate"
                ? openGallery()
                : select(true)
            }
            {...(web && {
              tabIndex: showAll ? -1 : 0,
              "aria-valuemin": 1,
              "aria-valuemax": sports.length,
              "aria-valuenow": index + 1,
              "aria-valuetext":
                sport + ", " + (index + 1) + " of " + sports.length,
              onKeyDown: (event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  if (!event.repeat) openGallery();
                } else if (
                  event.key === "ArrowUp" ||
                  event.key === "ArrowDown"
                ) {
                  event.preventDefault();
                  if (event.key === "ArrowDown") select(true);
                }
              },
            })}
            onTouchStart={showAll || single ? undefined : begin}
            onTouchEnd={unlock}
            onTouchCancel={unlock}
            style={[
              styles.shell,
              { height },
              !showAll &&
                !single &&
                web && { touchAction: "pan-x pinch-zoom", userSelect: "none" },
            ]}
          >
            {(showAll
              ? [0]
              : [3, 2, 1, 0].filter(
                  (slot) =>
                    slot < sports.length &&
                    (slot !== 0 || draggingCard !== sport),
                )
            ).map((delta) => (
              <Face
                key={sports[position(delta)].name}
                item={sports[position(delta)]}
                height={height}
                progress={delta === 0 ? progress : revealProgress}
                delta={delta}
                expanded={showAll || single}
              />
            ))}
            <Pressable
              accessible={false}
              tabIndex={-1}
              style={StyleSheet.absoluteFill}
              delayLongPress={500}
              onPressIn={() => pressCard(true)}
              onPressOut={() => pressCard(false)}
              onLongPress={openGallery}
              onPress={() => {}}
            />
          </View>
        </Animated.View>
      )}
      {showAll && canAdd && (
        <Animated.View
          pointerEvents={gathering ? "none" : "auto"}
          style={{
            ...(gathering
              ? {
                  position: "absolute",
                  top: Animated.multiply(
                    listBottom,
                    Animated.subtract(1, gather),
                  ),
                }
              : { marginTop: listBottom }),
            width: "100%",
            paddingTop: faceInset,
            opacity: gathering
              ? gather.interpolate({
                  inputRange: [0, 0.45],
                  outputRange: [1, 0],
                  extrapolate: "clamp",
                })
              : addReveal,
            transform: [
              {
                scale: addReveal.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.88, 1],
                }),
              },
            ],
          }}
        >
          <AddSports
            height={height - faceInset}
            choose={choose}
            rows={rows}
            moving={moving}
            setMoving={setMoving}
            returning={returning}
            slide={slide}
            hidden={!!gathering}
          />
        </Animated.View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  foldHint: {
    position: "absolute",
    left: 10,
    top: 8,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#000000A0",
    borderRadius: 16,
    paddingHorizontal: 4,
    paddingVertical: 4,
    gap: 2,
  },
  shell: {
    zIndex: 1,
    overflow: "visible",
    alignItems: "center",
  },
  grip: {
    position: "absolute",
    alignSelf: "center",
    bottom: 8,
    width: 36,
    height: 3,
    borderRadius: 2,
    backgroundColor: "#FFFFFF66",
  },
  reflection: {
    position: "absolute",
    top: "-100%",
    height: "130%",
    width: "150%",
    left: "-25%",
    backgroundColor: "#D0FFF709",
    borderBottomWidth: 1,
    borderBottomColor: "#D0FFF712",
  },
  title: {
    textShadowColor: "#00241C",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 2,
  },
});
