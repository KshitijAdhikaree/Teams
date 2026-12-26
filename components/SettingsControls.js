import { Medallion } from "./CardFinish";
import React from "react";
import { View, Switch } from "react-native";
import { useUI, Row, T, Tap, Icon } from "./Kit";
export { FormCard as SettingsCard } from "./Kit";
export function Toggle({ label, value, onChange, hint, icon }) {
  const { c } = useUI();
  return (
    <Row style={{ minHeight: 46 }}>
      {icon && <Icon name={icon} size={21} />}
      <View style={{ flex: 1, gap: 3 }}>
        <T bold>{label}</T>
        {hint && (
          <T color={c.muted} size={13}>
            {hint}
          </T>
        )}
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        trackColor={{ true: c.primary, false: "#82958F" }}
      />
    </Row>
  );
}
export function LinkRow({ icon, label, detail, action }) {
  const { c } = useUI();
  return (
    <Tap
      accessibilityLabel={label}
      accessibilityHint={detail}
      onPress={action}
      style={{ paddingVertical: 8 }}
    >
      <Row>
        <Medallion small colors={[c.tint, c.green]}>
          <Icon name={icon} size={21} />
        </Medallion>
        <View style={{ flex: 1, gap: 3 }}>
          <T bold size={16}>
            {label}
          </T>
          <T color={c.muted} size={13}>
            {detail}
          </T>
        </View>
        <Icon name="chevron-right" color={c.muted} />
      </Row>
    </Tap>
  );
}
export function Badge({ style, number, name, active = false }) {
  const diamond = style.marker === "Diamond";
  return (
    <View
      style={{
        alignItems: "center",
        justifyContent: "center",
        width: 34,
        height: 34,
      }}
    >
      <View
        style={{
          position: "absolute",
          backgroundColor: active ? "#FFCB63" : style.home,
          borderWidth: 2,
          borderColor: "white",
          width: diamond ? 27 : 34,
          height: diamond ? 27 : 34,
          borderRadius: style.marker === "Circle" ? 18 : 6,
          transform: [{ rotate: diamond ? "45deg" : "0deg" }],
        }}
      />
      <T
        bold
        numberOfLines={1}
        size={13}
        color={active || style.home === "#F6F9F8" ? "#10261E" : "white"}
      >
        {style.numbers && number ? number : name.slice(0, 1).toUpperCase()}
      </T>
    </View>
  );
}
