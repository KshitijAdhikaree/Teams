import React, { useRef, useState } from "react";
import { Modal, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Btn, UI, useUI, useBackAction } from "../components/Kit";

export default function LineupButton({ game, fixture, compact = false }) {
  const ui = useUI();
  const { c, busy } = ui;
  const [visible, show] = useState(false);
  const backActions = useRef(new Set());
  const dismiss = () => {
    if (!busy) show(false);
  };
  function back() {
    if (busy) return;
    const nested = [...backActions.current].sort(
      (a, b) => b.priority - a.priority,
    )[0];
    if (nested) nested.run();
    else dismiss();
  }
  useBackAction(visible, back, 6);
  if (game.kind === "quick" && !game.teams.some((t) => t.players.length))
    return null;
  // Matchday can open this editor too, so load it only when requested.
  const Manager = visible ? require("./LineupManager").default : null;
  return (
    <>
      <Btn
        active={compact}
        style={compact ? { flex: 1.25, paddingHorizontal: 4 } : undefined}
        icon="strategy"
        label="View lineup"
        onPress={() => show(true)}
      />
      {visible && (
        <Modal
          visible
          onRequestClose={back}
          supportedOrientations={[
            "portrait",
            "landscape",
            "landscape-left",
            "landscape-right",
          ]}
        >
          <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
            <View
              style={{
                flex: 1,
                width: "100%",
                maxWidth: 1024,
                alignSelf: "center",
              }}
            >
              <UI.Provider value={{ ...ui, backActions }}>
                <Manager
                  modal
                  onBack={back}
                  source={game}
                  fixture={fixture}
                  dismiss={dismiss}
                />
              </UI.Provider>
            </View>
          </SafeAreaView>
        </Modal>
      )}
    </>
  );
}
