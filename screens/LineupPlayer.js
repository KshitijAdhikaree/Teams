import React, { useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import {
  Avatar,
  Btn,
  Card,
  Icon,
  Input,
  Row,
  T,
  Tap,
  useBackAction,
  useUI,
} from "../components/Kit";
import { roleChange } from "../utils/lineup";
import { DeckAction, DeckChoices } from "../components/DeckUI";

export default function LineupPlayer({
  player,
  spot,
  formation,
  lineup,
  onClose,
  onApply,
  onPreview,
  onSwap,
}) {
  const { c, meta, motionOff } = useUI();
  const [availability, setAvailability] = useState(
    player.availability || "Available",
  );
  const [role, setRole] = useState(spot?.role || player.position || "");
  const [bench, setBench] = useState(!spot);
  const positions = bench
    ? meta.positions
    : meta.positions.filter((name) =>
        formation.slots.some((slot) => slot.role === name),
      );
  const placement = React.useMemo(
    () => roleChange(formation, lineup.positions, player.id, role),
    [formation, lineup.positions, player.id, role],
  );
  React.useEffect(() => {
    onPreview(bench ? null : placement.positions);
    return () => onPreview(null);
  }, [bench, placement, onPreview]);
  const teammate = lineup.players.find((p) => p.id === placement.swappedId);
  const [skill, setSkill] = useState(player.skill || 3);
  const [jersey, setJersey] = useState(String(player.jersey || ""));
  const [roles, showRoles] = useState(null);
  const field = React.useRef(null);
  const root = React.useRef(null);
  const dismiss = () => (roles ? showRoles(null) : onClose());
  function openPositions() {
    Keyboard.dismiss();
    root.current?.measureInWindow((left, top, w, h) => {
      field.current?.measureInWindow((x, y, width, height) => {
        const above = y - top - 16;
        const below = h - above - height - 32;
        const up = below < positions.length * 44 + 12 && above > below;
        showRoles({
          left: x - left,
          width: Math.min(Math.max(width, 204), w - (x - left) - 12),
          maxHeight: Math.max(88, up ? above : below),
          ...(up
            ? { bottom: h - (y - top) + 5 }
            : { top: y - top + height + 5 }),
        });
      });
    });
  }
  const unavailable = availability === "Unavailable";
  const dirty =
    availability !== (player.availability || "Available") ||
    bench !== !spot ||
    role !== (spot?.role || player.position || "") ||
    skill !== (player.skill || 3) ||
    jersey !== String(player.jersey || "");
  useBackAction(true, dismiss, 5);

  return (
    <Modal
      visible
      transparent
      animationType={motionOff ? "none" : "fade"}
      onRequestClose={dismiss}
      supportedOrientations={[
        "portrait",
        "landscape",
        "landscape-left",
        "landscape-right",
      ]}
    >
      <View
        ref={root}
        collapsable={false}
        style={{ flex: 1 }}
        onLayout={() => showRoles(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1, justifyContent: "center", padding: 16 }}
        >
          <Pressable
            accessible={false}
            onPress={onClose}
            style={[StyleSheet.absoluteFill, { backgroundColor: "#020910AA" }]}
          />
          <Card
            style={{
              width: "100%",
              alignSelf: "center",
              maxWidth: 420,
              maxHeight: "92%",
              padding: 14,
            }}
          >
            <Row>
              <Avatar p={player} />
              <View style={{ flex: 1, gap: 3 }}>
                <T bold size={18} accessibilityRole="header" numberOfLines={2}>
                  {player.name}
                </T>
                <T size={12} color={c.muted}>
                  This lineup only
                </T>
              </View>
              <Tap
                accessibilityLabel="Close player"
                onPress={onClose}
                style={{
                  width: 44,
                  alignItems: "center",
                  borderRadius: 14,
                  backgroundColor: c.tint,
                }}
              >
                <Icon name="close" />
              </Tap>
            </Row>
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              style={{ flexGrow: 0 }}
              contentContainerStyle={{ gap: 12, paddingVertical: 2 }}
            >
              {spot && (
                <Row style={{ gap: 7 }}>
                  <Btn
                    icon="strategy"
                    label="On field"
                    active={!bench}
                    disabled={unavailable}
                    style={{ flex: 1, paddingHorizontal: 4 }}
                    onPress={() => {
                      if (!formation.slots.some((slot) => slot.role === role))
                        setRole(spot.role || "");
                      setBench(false);
                    }}
                  />
                  <Btn
                    icon="seat-outline"
                    label="Bench"
                    active={bench}
                    style={{ flex: 1, paddingHorizontal: 4 }}
                    onPress={() => setBench(true)}
                  />
                </Row>
              )}
              <T bold size={14}>
                Availability
              </T>
              <DeckChoices
                proportional
                items={["Available", "Maybe", "Unavailable"]}
                value={availability}
                change={(value) => {
                  setAvailability(value);
                  if (value === "Unavailable") setBench(true);
                }}
              />
              {unavailable && spot && (
                <T size={13} color={c.muted}>
                  Updating will move this player to the bench.
                </T>
              )}
              <Row style={{ alignItems: "flex-end" }}>
                <View style={{ flex: 1, gap: 6 }}>
                  <T bold size={13}>
                    Position
                  </T>
                  <View ref={field} collapsable={false}>
                    <Tap
                      accessibilityLabel="Change position"
                      accessibilityState={{ expanded: !!roles }}
                      onPress={openPositions}
                      style={{
                        minHeight: 48,
                        backgroundColor: c.bg,
                        borderRadius: 13,
                        paddingHorizontal: 10,
                        borderWidth: 1,
                        borderColor: roles ? c.green : c.line,
                      }}
                    >
                      <Row style={{ gap: 4 }}>
                        <T style={{ flex: 1 }} size={14}>
                          {role || "Choose"}
                        </T>
                        <Icon
                          name={roles ? "chevron-up" : "chevron-down"}
                          size={18}
                        />
                      </Row>
                    </Tap>
                  </View>
                </View>
                <View style={{ width: 86 }}>
                  <Input
                    label="Jersey no."
                    placeholder="–"
                    keyboardType="number-pad"
                    value={jersey}
                    maxLength={3}
                    onChangeText={(v) => setJersey(v.replace(/\D/g, ""))}
                  />
                </View>
              </Row>
              {!bench && placement.positions !== lineup.positions && (
                <Row style={{ gap: 6 }}>
                  <Icon
                    name={teammate ? "swap-horizontal" : "map-marker-outline"}
                    size={18}
                  />
                  <T accessibilityLiveRegion="polite" color={c.green} size={13}>
                    {teammate
                      ? "Swap with " + teammate.name + " at " + role
                      : "Move to open " + role + " spot"}
                  </T>
                </Row>
              )}
              <T bold size={14}>
                Skill · {skill}/5
              </T>
              <DeckChoices
                items={[1, 2, 3, 4, 5]}
                labelPrefix="Skill "
                value={skill}
                change={setSkill}
              />
            </ScrollView>
            <Row style={{ gap: 8 }}>
              {dirty || unavailable ? (
                <Btn label="Cancel" onPress={onClose} />
              ) : (
                <Btn
                  icon="swap-horizontal"
                  label={spot ? "Swap" : "Place"}
                  onPress={onSwap}
                  style={{ paddingHorizontal: 9 }}
                />
              )}
              <DeckAction
                icon="check"
                label="Update player"
                style={{ flex: 1 }}
                onPress={() =>
                  onApply({
                    availability,
                    role,
                    jersey: jersey.trim(),
                    skill,
                    bench,
                    placement,
                  })
                }
              />
            </Row>
          </Card>
        </KeyboardAvoidingView>
        {roles && (
          <>
            <Pressable
              accessible={false}
              style={StyleSheet.absoluteFill}
              onPress={() => showRoles(null)}
            />
            <View
              style={{
                position: "absolute",
                ...roles,
                backgroundColor: c.card,
                borderWidth: 1,
                borderColor: c.line,
                borderRadius: 15,
                padding: 4,
                elevation: 12,
                shadowColor: "#001524",
                shadowOpacity: 0.32,
                shadowRadius: 12,
                shadowOffset: { width: 0, height: 5 },
              }}
            >
              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="always"
              >
                {positions.map((name) => {
                  const active = role === name;
                  return (
                    <Tap
                      key={name}
                      accessibilityLabel={name}
                      accessibilityState={{ selected: active }}
                      onPress={() => {
                        setRole(name);
                        showRoles(null);
                      }}
                      style={{
                        paddingHorizontal: 10,
                        borderRadius: 11,
                        backgroundColor: active ? c.tint : c.card,
                      }}
                    >
                      <Row>
                        <T
                          size={14}
                          bold={active}
                          color={active ? c.green : c.ink}
                          style={{ flex: 1 }}
                        >
                          {name}
                        </T>
                        {active && <Icon name="check" size={19} />}
                      </Row>
                    </Tap>
                  );
                })}
              </ScrollView>
            </View>
          </>
        )}
      </View>
    </Modal>
  );
}
