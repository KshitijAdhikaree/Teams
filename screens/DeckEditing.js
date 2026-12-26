import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  PanResponder,
  Platform,
  View,
  useWindowDimensions,
} from "react-native";
import { Btn, Card, Icon, Row, T, Tap, useUI } from "../components/Kit";

export function RemoveFavoriteDialog({ name, cancel, confirm }) {
  const { c, motionOff } = useUI();
  return (
    <Modal
      transparent
      animationType={motionOff ? "none" : "fade"}
      onRequestClose={cancel}
    >
      <View style={{ flex: 1, justifyContent: "center", padding: 20 }}>
        <Pressable
          accessible={false}
          onPress={cancel}
          style={[StyleSheet.absoluteFill, { backgroundColor: "#02091099" }]}
        />
        <Card
          style={{
            width: "100%",
            maxWidth: 400,
            alignSelf: "center",
            padding: 20,
            gap: 16,
          }}
        >
          <T bold size={21} accessibilityRole="header">
            Remove {name} from Favorites?
          </T>
          <T color={c.muted}>
            Your players and saved games will stay here. You can add {name} back
            anytime.
          </T>
          <Row style={{ gap: 10 }}>
            <Btn style={{ flex: 1 }} label="Cancel" onPress={cancel} />
            <Btn style={{ flex: 1 }} label="Remove" danger onPress={confirm} />
          </Row>
        </Card>
      </View>
    </Modal>
  );
}

const web = Platform.OS === "web";

export function useDeckEditing(items, step) {
  const { scroll, scrollY, busy, changeOptions } = useUI();
  const { height } = useWindowDimensions();
  const [preview, setPreview] = useState(null);
  const session = useRef(null);
  const offset = useRef(new Animated.Value(0)).current;

  function move(from, to) {
    if (busy || from === to || to < 0 || to >= items.length) return;
    const favorites = items.map((item) => item.name);
    favorites.splice(to, 0, favorites.splice(from, 1)[0]);
    changeOptions({ favorites, customFavoriteOrder: true });
  }

  function remove(name) {
    if (busy || session.current) return;
    return changeOptions({
      favorites: items.map((item) => item.name).filter((n) => n !== name),
      customFavoriteOrder: true,
    });
  }

  function update() {
    const s = session.current;
    if (!s) return;
    const y = s.dy + scrollY.current - s.start;
    const row = Math.max(0, Math.min(items.length - 1, s.from + y / step));
    offset.setValue((row - s.from) * step);
    const to = Math.round(row);
    if (s.to !== to) {
      s.to = to;
      setPreview({ from: s.from, to });
    }
    const speed = s.y < 105 ? -8 : s.y > height - 64 ? 8 : 0;
    if (speed) {
      scroll.current?.scrollTo({
        y: Math.max(0, scrollY.current + speed),
        animated: false,
      });
      s.frame = requestAnimationFrame(update);
    }
  }

  function stop() {
    if (!session.current) return;
    cancelAnimationFrame(session.current.frame);
    session.current = null;
    if (!web) scroll.current?.setNativeProps({ scrollEnabled: true });
  }
  useEffect(() => stop, [scroll]);

  function finish(commit) {
    const s = session.current;
    if (!s) return;
    stop();
    setPreview(null);
    if (commit) move(s.from, s.to);
  }

  function handlers(from) {
    return PanResponder.create({
      onStartShouldSetPanResponder: () => !busy && !session.current,
      onPanResponderGrant: () => {
        if (!web) scroll.current?.setNativeProps({ scrollEnabled: false });
        session.current = { from, to: from, start: scrollY.current };
        offset.setValue(0);
        setPreview({ from, to: from });
      },
      onPanResponderMove: (_, { dy, moveY }) => {
        const s = session.current;
        if (!s) return;
        cancelAnimationFrame(s.frame);
        s.dy = dy;
        s.y = moveY;
        update();
      },
      onPanResponderRelease: () => finish(true),
      onPanResponderTerminate: () => finish(false),
      onPanResponderTerminationRequest: () => false,
    }).panHandlers;
  }
  // A card can stay in the same row while other cards trade places.
  // Refresh its gesture callbacks when the saved order or geometry changes.
  const order = items.map((item) => item.name).join("|");
  const { options } = useUI();
  const grips = React.useMemo(
    () => items.map((_, row) => handlers(row)),
    [order, options, busy, height, step],
  );
  return { preview, offset, grips, remove, move };
}

export function DeckControls({ editing, row, count, name }) {
  const move = (delta) => editing.move(row, row + delta);
  const button = {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  };
  return (
    <View
      style={{
        position: "absolute",
        right: 10,
        top: 0,
        bottom: 0,
        justifyContent: "center",
      }}
      pointerEvents="box-none"
    >
      <View
        style={{
          backgroundColor: "#071019D9",
          borderRadius: 22,
          borderWidth: 1,
          borderColor: "#FFFFFF40",
        }}
      >
        <Tap
          accessibilityLabel={"Remove " + name + " from favorites"}
          accessibilityHint="Keeps players and saved games"
          onPress={() => editing.requestRemoval(name)}
          style={button}
        >
          <Icon name="minus-circle-outline" color="white" size={22} />
        </Tap>
        {count > 1 && (
          <View
            {...editing.grips[row]}
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel={"Reorder " + name}
            accessibilityValue={{ min: 1, max: count, now: row + 1 }}
            accessibilityActions={[
              { name: "increment" },
              { name: "decrement" },
            ]}
            onAccessibilityAction={(e) =>
              move(e.nativeEvent.actionName === "increment" ? 1 : -1)
            }
            {...(web && {
              tabIndex: 0,
              "aria-valuemin": 1,
              "aria-valuemax": count,
              "aria-valuenow": row + 1,
              onKeyDown: (e) => {
                if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
                e.preventDefault();
                move(e.key === "ArrowUp" ? -1 : 1);
              },
            })}
            style={[
              button,
              { borderTopWidth: 1, borderColor: "#FFFFFF30" },
              web && {
                touchAction: "none",
                userSelect: "none",
                cursor: editing.preview ? "grabbing" : "grab",
              },
            ]}
          >
            <View pointerEvents="none">
              <Icon name="drag-horizontal" color="white" size={26} />
            </View>
          </View>
        )}
      </View>
    </View>
  );
}
