import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";

import { colors, fonts, radius } from "@/lib/theme";

type Props = {
  label: string;
  onPress: () => void;
  /** Face colour and the darker "edge" under it */
  color?: string;
  edge?: string;
  textColor?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Style for the coloured face itself (e.g. a fixed height so cards line up) */
  faceStyle?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  children?: React.ReactNode;
};

/** A chunky game button: it sits on a darker edge and sinks into it when pressed. */
export function GameButton({ label, onPress, color = colors.card, edge = colors.line, textColor = colors.ink, disabled, style, faceStyle, accessibilityLabel, children }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      style={[styles.wrap, style]}
    >
      {({ pressed }) => (
        <View style={[styles.edge, { backgroundColor: edge }]}>
          <View style={[styles.face, { backgroundColor: color, transform: [{ translateY: pressed && !disabled ? 0 : -5 }] }, faceStyle, disabled && styles.disabled]}>
            {children ?? <Text style={[styles.label, { color: textColor }]}>{label}</Text>}
          </View>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: 5 },
  edge: { borderRadius: radius.button },
  face: { borderRadius: radius.button, paddingVertical: 16, paddingHorizontal: 18, borderWidth: 2, borderColor: "rgba(27,21,55,0.08)" },
  label: { fontFamily: fonts.bodyBold, fontSize: 18, textAlign: "center" },
  disabled: { opacity: 0.55 },
});
