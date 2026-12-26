import React, { useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Btn, Card, Icon, Input, Row, T, Tap, useUI } from "../components/Kit";
import { SectionHeading } from "../components/DeckUI";
import { expo } from "../app.json";

const store =
  "https://play.google.com/store/apps/details?id=" + expo.android.package;
const version = "Version " + expo.version;
const about = "About TeamUp";
const help = "Help & feedback";
const privacy = "Privacy";
const terms = "Terms of use";
const resetTitle = "Reset TeamUp";
const share = "Share app";
const feedback = "Send feedback";

const articles = {
  [about]: [
    [
      "Made for game day",
      "Organize a pickup game or plan a starting lineup across ten sports. TeamUp works without an account.",
    ],
    [
      "Quick Teams",
      "Split players randomly, balance teams by skill or pick each team yourself.",
    ],
    [
      "Lineup Manager",
      "Choose a formation, arrange players on the field and save a lineup for next time.",
    ],
  ],
  [help]: [
    [
      "How do I see a field?",
      "Choose a sport on Home and open Lineup Manager. Drag players to arrange them. If nobody is available, try the 12-player sample squad or tap Use my players. Pick a smaller formation above the field to move extra players to the bench.",
    ],
    [
      "How do I track a match?",
      "Create teams or a lineup and tap Start match. Use +1 for a point or Record scorer to credit a player. Finish the match and save the result to update Saved → Stats.",
    ],
    [
      "How do I run a tournament?",
      "Generate three to six teams. Choose Start tournament and select Round robin or Knockout. Tap a fixture to switch matches. Pause your timer before starting another.",
    ],
    [
      "How are teams balanced?",
      "TeamUp compares skill and positions. Attack and defense each contribute a quarter of the rating and default to skill. Choose Customize teams to pin players before reshuffling.",
    ],
    [
      "How do I move to a new phone?",
      "In Settings, open Data & backup and export a file. Transfer it privately, then choose the backup on your new phone. Preview the changes before confirming Merge or Replace.",
    ],
    [
      "How do I add guests?",
      "Open Quick Teams and choose Paste names. Use commas or one name per line. Turn on Save newcomers to shared roster to use these players in every sport. Leave it off for one-time guests.",
    ],
    [
      "How do I move a player?",
      "Tap two players to swap them. On the field you can also drag a player or select one and use the direction buttons.",
    ],
    [
      "How do I replay a game?",
      "Open Saved and tap Replay. Save the rematch as a copy to keep the original.",
    ],
    [
      "Where are my games?",
      "Your roster works across all sports. Positions, attendance, ratings and saved games stay with each sport. On Home, swipe down on the sport card to switch favorites. Hold the card to add or select a sport.",
    ],
  ],
  [privacy]: [
    [
      "Backup files",
      "Anyone with an exported backup can read it, including roster photos and results. Contact details and notes are optional. Resetting TeamUp does not delete files you have exported.",
    ],
    [
      "On this device",
      "TeamUp stores your preferences, roster and saved games locally in this app or browser. Player profiles can include contact information, notes, availability and skill ratings. There is no TeamUp account or cloud sync.",
    ],
    [
      "Saved matches",
      "Games keep copies of player details, even after you remove someone from your roster. Delete the saved games too if you want to remove those copies.",
    ],
    [
      "What you share",
      "Game exports may include player names, jersey numbers and match details. App sharing includes the Google Play link. Feedback includes the text you enter, the app version and platform. Review the information and choose who receives it.",
    ],
    [
      "External services",
      "Opening Google Play or using another app to share information is subject to that service’s privacy practices.",
    ],
    [
      "Deleting data",
      "Use Reset TeamUp to erase local app data across all sports. This cannot recall copies already shared.",
    ],
  ],
  [terms]: [
    [
      "Using TeamUp",
      "Use TeamUp to manage games and rosters. Only add or share player information and images you have permission to use.",
    ],
    [
      "Team suggestions",
      "Balanced teams use the ratings you provide. Check player availability and assignments before sharing.",
    ],
    [
      "Keeping your records",
      "Save important results outside the app before uninstalling, clearing browser storage or erasing data. TeamUp cannot recover deleted local records.",
    ],
    [
      "Other services",
      "Google Play and the apps you choose for sharing have their own terms.",
    ],
  ],
};

export default function SettingsExtras({ reset, error }) {
  const { c, busy, motionOff } = useUI();
  const [panel, setPanel] = useState("");
  const [message, setMessage] = useState("");
  const [confirm, setConfirm] = useState("");
  const [notice, setNotice] = useState("");
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const body =
    panel === feedback
      ? "TeamUp feedback · " +
        version +
        " · " +
        Platform.OS +
        "\n\n" +
        message.trim()
      : "Try TeamUp for quick teams and match lineups.\n" + store;

  function open(name) {
    setConfirm("");
    setNotice("");
    setPanel(name);
  }

  function close() {
    if (!busy) open("");
  }

  async function rate() {
    try {
      if (Platform.OS === "web") {
        window.open(store, "_blank", "noopener,noreferrer");
      } else {
        await Linking.openURL(store);
      }
    } catch {
      open("Rate app");
    }
  }

  async function send() {
    setNotice("");
    try {
      if (Platform.OS !== "web") {
        await Share.share({ message: body });
      } else if (navigator.share) {
        await navigator.share({ text: body });
      } else {
        await navigator.clipboard.writeText(body);
        setNotice("Copied. Paste it into the app of your choice.");
      }
    } catch (e) {
      if (e.name !== "AbortError")
        setNotice("Select and copy the text above to share it.");
    }
  }

  function item(icon, label, action, detail, danger = false) {
    return (
      <Tap
        onPress={action}
        accessibilityLabel={label}
        style={{ paddingVertical: 8 }}
      >
        <Row>
          <View
            style={{
              backgroundColor: danger ? c.red + "18" : c.tint,
              padding: 10,
              borderRadius: 13,
            }}
          >
            <Icon name={icon} size={21} color={danger ? c.red : c.green} />
          </View>
          <View style={{ flex: 1 }}>
            <T bold color={danger ? c.red : c.ink}>
              {label}
            </T>
            {detail && (
              <T size={13} color={c.muted}>
                {detail}
              </T>
            )}
          </View>
          <Icon
            name={action === rate ? "open-in-new" : "chevron-right"}
            color={c.muted}
            size={19}
          />
        </Row>
      </Tap>
    );
  }

  const destructive = panel === "Erase all data";
  const canShare = Platform.OS !== "web" || !!navigator.share;
  return (
    <>
      <SectionHeading>Support</SectionHeading>
      <Card style={{ gap: 3 }}>
        {item("help-circle-outline", help, () => open(help))}
        {item("star-outline", "Rate app", rate, "Google Play")}
        {item("share-variant-outline", share, () => open(share))}
      </Card>
      <SectionHeading>About</SectionHeading>
      <Card style={{ gap: 3 }}>
        {item("information-outline", about, () => open(about), version)}
        {item("shield-lock-outline", privacy, () => open(privacy))}
        {item("file-document-outline", terms, () => open(terms))}
      </Card>
      <SectionHeading>Device data</SectionHeading>
      <Card style={{ gap: 3 }}>
        {item(
          "restore",
          resetTitle,
          () => open(resetTitle),
          "Reset preferences or erase all data",
          true,
        )}
      </Card>
      <Modal
        visible={!!panel}
        transparent
        animationType={motionOff ? "none" : "fade"}
        onRequestClose={close}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{
            flex: 1,
            backgroundColor: "#06140FB0",
            justifyContent: "center",
            alignItems: "center",
            padding: 14,
          }}
        >
          <Pressable
            accessible={false}
            disabled={busy}
            onPress={close}
            style={StyleSheet.absoluteFill}
          />
          <Card
            style={{
              width: "100%",
              maxWidth: 520,
              maxHeight: height - insets.top - insets.bottom - 44,
            }}
          >
            <Row style={{ justifyContent: "space-between" }}>
              <T bold size={21}>
                {panel}
              </T>
              <Tap
                accessibilityLabel="Close"
                disabled={busy}
                onPress={close}
                style={{ width: 44, alignItems: "center" }}
              >
                <Icon name="close" color={c.ink} />
              </Tap>
            </Row>
            <ScrollView
              showsVerticalScrollIndicator={false}
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ gap: 16, paddingBottom: 6 }}
            >
              {panel === about && (
                <Row>
                  <Image
                    source={require("../assets/icon.png")}
                    style={{ width: 60, height: 60, borderRadius: 15 }}
                  />
                  <View>
                    <T bold size={22}>
                      TeamUp
                    </T>
                    <T color={c.muted}>{version}</T>
                  </View>
                </Row>
              )}
              {articles[panel]?.map(([title, text]) => (
                <View key={title} style={{ gap: 4 }}>
                  <T bold>{title}</T>
                  <T color={c.muted} style={{ lineHeight: 22 }}>
                    {text}
                  </T>
                </View>
              ))}
              {panel === help && (
                <Btn
                  label={feedback}
                  icon="message-outline"
                  primary
                  onPress={() => open(feedback)}
                />
              )}
              {panel === feedback && (
                <>
                  <Input
                    label="What could we improve?"
                    multiline
                    value={message}
                    onChangeText={(text) => {
                      setMessage(text);
                      setNotice("");
                    }}
                    placeholder="Describe your idea or what went wrong."
                    style={{ minHeight: 110, textAlignVertical: "top" }}
                  />
                  <T color={c.muted}>
                    Choose a recipient in your messaging app. You can also use
                    App support on Google Play to find the developer.
                  </T>
                  <Btn label="Open Google Play" onPress={rate} />
                </>
              )}
              {(panel === share ||
                panel === feedback ||
                panel === "Rate app") && (
                <>
                  <T selectable style={{ lineHeight: 22 }}>
                    {panel === "Rate app" ? store : body}
                  </T>
                  {panel !== "Rate app" && (
                    <Btn
                      primary
                      label={
                        canShare
                          ? "Share via…"
                          : panel === feedback
                            ? "Copy feedback"
                            : "Copy message and link"
                      }
                      onPress={send}
                      disabled={panel === feedback && !message.trim()}
                    />
                  )}
                  {!!notice && <T accessibilityLiveRegion="polite">{notice}</T>}
                </>
              )}
              {panel === resetTitle && (
                <>
                  <T>Choose what to reset on this device.</T>
                  {item(
                    "tune",
                    "Reset preferences",
                    () => open("Reset preferences"),
                    "Keep all players and saved games",
                  )}
                  {item(
                    "delete-outline",
                    "Erase all data",
                    () => open("Erase all data"),
                    "All sports, players, games and preferences",
                    true,
                  )}
                </>
              )}
              {(destructive || panel === "Reset preferences") && (
                <>
                  <T style={{ lineHeight: 22 }}>
                    {destructive
                      ? "This permanently deletes your roster, every saved game, guest, draft and preference on this device across all sports. This cannot be undone."
                      : "Restore System appearance and choose your sport again. Your roster, drafts and saved games will stay on this device."}
                  </T>
                  {destructive && (
                    <Input
                      label="Type RESET to confirm"
                      autoCapitalize="characters"
                      autoCorrect={false}
                      value={confirm}
                      onChangeText={setConfirm}
                    />
                  )}
                  {!!error && <T color={c.red}>{error}</T>}
                  <Btn
                    label={panel}
                    danger={destructive}
                    primary={!destructive}
                    disabled={busy || (destructive && confirm !== "RESET")}
                    onPress={() => reset(destructive)}
                  />
                  <Btn label="Cancel" disabled={busy} onPress={close} />
                </>
              )}
            </ScrollView>
          </Card>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}
