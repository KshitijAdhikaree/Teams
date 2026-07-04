import React from "react";
import ActionButton from "./ActionButton";

const Button = ({ title, loading = false, onPress, style }) => (
  <ActionButton title={title} loading={loading} onPress={onPress} style={style} />
);

export default Button;
