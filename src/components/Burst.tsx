import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";

const COUNT = 16;
// Fixed "random" offsets (rendering must stay pure): each particle flies a slightly different way.
const JITTER = Array.from({ length: COUNT }, (_, i) => (Math.sin(i * 12.9898) * 43758.5453) % 1).map((x) => Math.abs(x));

/** A small burst of shapes flying out from the centre: the reward for a right answer. Mount it to play it once. */
export function Burst({ colors }: { colors: string[] }) {
  const reduce = useReducedMotion();
  if (reduce) return null;
  return (
    <View style={styles.origin} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: COUNT }, (_, i) => (
        <Particle key={i} angle={(i / COUNT) * Math.PI * 2 + JITTER[i] * 0.4} distance={70 + JITTER[(i + 5) % COUNT] * 70} color={colors[i % colors.length]} round={i % 3 === 0} />
      ))}
    </View>
  );
}

function Particle({ angle, distance, color, round }: { angle: number; distance: number; color: string; round: boolean }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) });
  }, [p]);
  const style = useAnimatedStyle(() => ({
    opacity: 1 - p.value,
    transform: [
      { translateX: Math.cos(angle) * distance * p.value },
      { translateY: Math.sin(angle) * distance * p.value - 20 * p.value },
      { rotate: `${p.value * 220}deg` },
      { scale: 1 - p.value * 0.4 },
    ],
  }));
  return <Animated.View style={[styles.particle, { backgroundColor: color, borderRadius: round ? 6 : 2 }, style]} />;
}

const styles = StyleSheet.create({
  origin: { position: "absolute", left: "50%", top: "40%", width: 0, height: 0 },
  particle: { position: "absolute", width: 11, height: 11, marginLeft: -5, marginTop: -5 },
});
