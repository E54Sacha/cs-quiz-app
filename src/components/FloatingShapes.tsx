import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming } from "react-native-reanimated";

import { seededRandom } from "@/lib/random";
import { fonts } from "@/lib/theme";

/** Symbols that float behind the quiz, one set per subject. */
const GLYPHS: Record<string, string[]> = {
  cs: ["{ }", "</>", "01", "λ", "#", "=>", "[ ]", "&&"],
  maths: ["π", "∑", "√", "×", "+", "∞", "≈", "x²"],
  physics: ["Δ", "Ω", "λ", "→", "∫", "c", "E", "ν"],
  chemistry: ["H₂O", "pH", "O₂", "C", "Na", "e⁻", "CO₂", "Fe"],
  // Discover themes
  Space: ["★", "✦", "☾", "◯", "✧", "·", "☄", "○"],
  Music: ["♪", "♫", "♩", "♬", "𝄞", "♭", "♯", "♪"],
  Sport: ["●", "◎", "▲", "1st", "◆", "○", "★", "◎"],
};
const DEFAULT_GLYPHS = ["?", "!", "✦", "★", "◆", "●", "▲", "✳"];

type Props = { subject: string; color: string };

/**
 * Slow floating shapes in the empty part of the screen, themed by subject.
 * Purely decorative: never catches taps, hidden from screen readers, still when "reduce motion" is on.
 */
export function FloatingShapes({ subject, color }: Props) {
  const glyphs = GLYPHS[subject] ?? DEFAULT_GLYPHS;
  const random = seededRandom(subject || "recall");
  const items = glyphs.map((glyph, i) => ({
    glyph,
    left: `${8 + random() * 80}%` as const,
    top: `${45 + random() * 48}%` as const, // lower half: the question sits at the top
    size: 26 + Math.round(random() * 26),
    duration: 3800 + Math.round(random() * 3000),
    delay: i * 250,
  }));
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {items.map((item, i) => (
        <Floater key={i} {...item} color={color} />
      ))}
    </View>
  );
}

function Floater({ glyph, left, top, size, duration, delay, color }: { glyph: string; left: `${number}%`; top: `${number}%`; size: number; duration: number; delay: number; color: string }) {
  const reduce = useReducedMotion();
  const t = useSharedValue(0);

  useEffect(() => {
    if (reduce) return;
    t.value = withDelay(delay, withRepeat(withTiming(1, { duration, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [reduce, delay, duration, t]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: -16 + t.value * 32 }, { rotate: `${-8 + t.value * 16}deg` }],
  }));

  return (
    <Animated.View style={[styles.floater, { left, top }, style]}>
      <Text style={[styles.glyph, { fontSize: size, color }]}>{glyph}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  floater: { position: "absolute" },
  glyph: { fontFamily: fonts.display, opacity: 0.13 },
});
