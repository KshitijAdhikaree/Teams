import React, { useState, useEffect } from "react";
import { View, Platform } from "react-native";
import * as Picker from "expo-document-picker";
import * as FS from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { useUI, T, Card, Btn, Row, Choices, Input } from "../components/Kit";
import { Toggle } from "../components/SettingsControls";
import {
  snapshot,
  redact,
  parseBackup,
  countRecords,
  planRestore,
  restore,
  equalData,
} from "../utils/backup";

async function exportFile(data) {
  const body = JSON.stringify(data);
  const name = "TeamUp-" + new Date().toISOString().slice(0, 10) + ".json";
  if (Platform.OS === "web") {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([body], { type: "application/json" }),
    );
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  } else {
    if (!(await Sharing.isAvailableAsync()))
      throw Error("File sharing is unavailable on this device.");
    const uri = FS.cacheDirectory + name;
    try {
      await FS.writeAsStringAsync(uri, body);
      await Sharing.shareAsync(uri, {
        mimeType: "application/json",
        UTI: "public.json",
      });
    } finally {
      await FS.deleteAsync(uri, { idempotent: true });
    }
  }
}
async function pick() {
  const res = await Picker.getDocumentAsync({
    type: Platform.OS === "android" ? "*/*" : "application/json",
    copyToCacheDirectory: true,
    base64: false,
  });
  if (res.canceled) return;
  const file = res.assets[0];
  try {
    if (file.size > 20000000) throw Error("Choose a backup under 20 MB.");
    const data =
      Platform.OS === "web"
        ? await file.file.text()
        : await FS.readAsStringAsync(file.uri);
    return parseBackup(data);
  } finally {
    if (Platform.OS !== "web" && file.uri.startsWith(FS.cacheDirectory))
      await FS.deleteAsync(file.uri, { idempotent: true });
  }
}
const summary = (data) =>
  countRecords(data, "players") +
  " players · " +
  countRecords(data, "games") +
  " games";
function differences(a, b) {
  return Object.keys({ ...a, ...b })
    .filter((k) => !equalData(a[k], b[k]))
    .map((k) => {
      const display = (x) =>
        Array.isArray(x)
          ? x
              .map((p) =>
                p.players
                  ? p.name +
                    " (" +
                    p.players.map((v) => v.name).join(", ") +
                    ")"
                  : p.name || [p.playerId, p.x, p.y].join(" · "),
              )
              .join(", ")
          : String(x ?? "—");
      return k + " · " + display(a[k]) + " → " + display(b[k]);
    })
    .join("\n");
}
export default function Backup() {
  const { c, busy, run, reload, scroll } = useUI();
  const [device, setDevice] = useState(),
    [file, setFile] = useState(),
    [mode, modeSet] = useState("Merge"),
    [choices, setChoices] = useState({}),
    [confirm, setConfirm] = useState("");
  const [contacts, setContacts] = useState(false),
    [notes, setNotes] = useState(false),
    [usePrefs, usePrefsSet] = useState(false);
  useEffect(() => {
    let alive = true;
    snapshot()
      .then((d) => {
        if (alive) setDevice(d);
      })
      .catch((e) => {
        if (alive) setDevice({ error: e.message });
      });
    return () => {
      alive = false;
    };
  }, []);
  if (!device || device.error)
    return <T>{device?.error || "Reading saved games…"}</T>;
  const replace = mode === "Replace";
  const plan = file && planRestore(device, file, replace, choices);
  function preview(data) {
    setFile(data);
    setChoices({});
    setConfirm("");
    modeSet("Merge");
    usePrefsSet(false);
    scroll.current?.scrollTo({ y: 0 });
  }
  if (file)
    return (
      <>
        <Card>
          <T bold size={18}>
            Restore preview
          </T>
          <T>Device · {summary(device)}</T>
          <T>Backup · {summary(file)}</T>
          <Choices
            items={["Merge", "Replace"]}
            value={mode}
            change={(m) => {
              modeSet(m);
              setConfirm("");
            }}
          />
          <T bold>
            {plan.added} new · {plan.matched} matching · {plan.removed} removed
          </T>
          <T color={c.muted}>After restore · {summary(plan.result)}</T>
          <T>
            Contacts {file.contacts ? "included" : "omitted"} · Notes{" "}
            {file.notes ? "included" : "omitted"}
          </T>
          {!replace && (
            <Toggle
              label="Use backup preferences"
              value={usePrefs}
              onChange={usePrefsSet}
            />
          )}
        </Card>
        {plan.conflicts.map((d, i) =>
          d.rename ? (
            <Card key={i}>
              <T>
                {d.name} · Different players named {d.original}. Both will be
                kept as separate records. One becomes {d.renamed}.
              </T>
            </Card>
          ) : (
            <Card key={d.id}>
              <T bold>
                {d.name} · {d.current.name}
              </T>
              <T color={c.muted}>Device → Backup</T>
              <T selectable>{differences(d.current, d.candidate)}</T>
              <Choices
                items={["Device", "Backup"]}
                value={choices[d.id] ? "Backup" : "Device"}
                change={(v) =>
                  setChoices({ ...choices, [d.id]: v === "Backup" })
                }
              />
            </Card>
          ),
        )}
        <Card>
          <T>
            Restoring closes unsaved drafts. Save any games you want to keep
            first.
          </T>
          {replace && (
            <>
              <T color={c.red}>
                Replace all sports and preferences with this file. Details
                omitted from the file will be lost.
              </T>
              <Input
                label="Type REPLACE to confirm"
                value={confirm}
                onChangeText={setConfirm}
                autoCapitalize="characters"
              />
            </>
          )}
          <Btn
            primary
            label={replace ? "Replace all data" : "Confirm merge"}
            disabled={busy || (replace && confirm !== "REPLACE")}
            onPress={() =>
              run(async () => {
                const fresh = await snapshot();
                if (
                  JSON.stringify({ ...fresh, created: null }) !==
                  JSON.stringify({ ...device, created: null })
                ) {
                  setDevice(fresh);
                  preview(file);
                  throw Error(
                    "Your device data changed. Review the updated preview.",
                  );
                }
                const result = plan.result;
                if (usePrefs && !replace)
                  for (const k of ["options", "theme", "preferredSports"])
                    result[k] = file[k];
                await restore(result);
                await reload(true);
              })
            }
          />
          <Btn
            label="Cancel restore"
            disabled={busy}
            onPress={() => preview(null)}
          />
        </Card>
      </>
    );
  const kb = Math.ceil(
    encodeURIComponent(JSON.stringify(device)).replace(/%../g, "x").length /
      1024,
  );
  return (
    <>
      <Card>
        <T color={c.green} bold>
          ON THIS DEVICE
        </T>
        <T size={27} bold>
          {kb} KB
        </T>
        <T>{summary(device)}</T>
        <T color={c.muted}>
          Estimated size of your saved data across all sports. Unsaved drafts
          stay out of backups.
        </T>
      </Card>
      <Card>
        <T bold size={18}>
          Export backup
        </T>
        <T>
          Includes rosters, teams, lineups and preferences. Choose which private
          details to add.
        </T>
        <Toggle
          label="Contact information"
          value={contacts}
          onChange={setContacts}
        />
        <Toggle label="Private notes" value={notes} onChange={setNotes} />
        <T size={13} color={c.muted}>
          Anyone with the file can read it. Keep it somewhere private.
        </T>
        <Btn
          primary
          icon="download-outline"
          disabled={busy}
          label="Export backup"
          onPress={() => run(() => exportFile(redact(device, contacts, notes)))}
        />
      </Card>
      <Card>
        <T size={18} bold>
          Restore from a file
        </T>
        <T color={c.muted}>Review changes before merging or replacing data.</T>
        <Btn
          icon="folder-open-outline"
          label="Choose backup"
          disabled={busy}
          onPress={() =>
            run(async () => {
              const data = await pick();
              if (data) preview(data);
            })
          }
        />
      </Card>
    </>
  );
}
