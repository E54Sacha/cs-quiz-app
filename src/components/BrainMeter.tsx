import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

// A stylised brain in a 100 × 90 box: two lobes made of bumps, joined at the top and bottom centre.
const BRAIN =
  "M50 14 C45 6 32 6 28 14 C18 12 10 20 13 30 C5 34 4 47 12 52 C8 61 15 71 26 70 C30 79 44 80 50 74 " +
  "C56 80 70 79 74 70 C85 71 92 61 88 52 C96 47 95 34 87 30 C90 20 82 12 72 14 C68 6 55 6 50 14 Z";
// The folds, drawn as lines on top.
const FOLDS =
  "M50 15 L50 73 M28 14 C31 21 26 26 20 29 M13 30 C20 33 25 39 23 46 M12 52 C20 51 27 55 30 62 M35 33 C40 37 40 44 34 48 " +
  "M72 14 C69 21 74 26 80 29 M87 30 C80 33 75 39 77 46 M88 52 C80 51 73 55 70 62 M65 33 C60 37 60 44 66 48";

type Props = {
  /** 0 to 1: how full the brain is */
  value: number;
  /** The colour around the brain, so the "cut-out" blends with the card behind it */
  background: string;
  fill: string;
  outline: string;
  size?: number;
};

/**
 * A brain that fills up like a glass: a coloured level rises behind an SVG "stencil" that has a brain-shaped hole,
 * with a gentle wave on top. Animating a plain View (not the SVG) keeps it smooth on phones and on the web.
 */
export function BrainMeter({ value, background, fill, outline, size = 116 }: Props) {
  const reduce = useReducedMotion();
  const level = useSharedValue(0);
  const wave = useSharedValue(0);
  const height = size * 0.9;

  useEffect(() => {
    level.value = withTiming(Math.max(0, Math.min(1, value)), { duration: reduce ? 0 : 1100, easing: Easing.out(Easing.cubic) });
  }, [value, reduce, level]);

  useEffect(() => {
    if (!reduce) wave.value = withRepeat(withTiming(1, { duration: 2400, easing: Easing.linear }), -1, false);
  }, [reduce, wave]);

  // The brain spans y = 6…80 of the 90-unit box: empty = level just under the brain (10 units from the bottom), full = above its top.
  const levelStyle = useAnimatedStyle(() => ({ height: ((10 + level.value * 76) / 90) * height, opacity: level.value > 0.005 ? 1 : 0 }));
  const waveStyle = useAnimatedStyle(() => ({ transform: [{ translateX: -wave.value * size }] }));

  return (
    <View style={{ width: size, height, overflow: "hidden" }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={[styles.level, { backgroundColor: fill }, levelStyle]}>
        {/* Two copies of one wave, side by side, slide left forever: it looks like a moving surface. */}
        <Animated.View style={[styles.waveRow, { width: size * 2, top: -7 }, waveStyle]}>
          {[0, 1].map((i) => (
            <Svg key={i} width={size} height={10} viewBox="0 0 100 10" preserveAspectRatio="none">
              <Path d="M0 6 C12 0 25 0 37.5 5 C50 10 62 10 75 5 C87 0 95 2 100 6 L100 10 L0 10 Z" fill={fill} />
            </Svg>
          ))}
        </Animated.View>
      </Animated.View>
      <Svg width={size} height={height} viewBox="0 0 100 90" style={StyleSheet.absoluteFill}>
        {/* Everything except the brain is painted with the card colour: the level only shows through the brain. */}
        <Path d={`M-1 -1 H101 V91 H-1 Z ${BRAIN}`} fill={background} fillRule="evenodd" />
        <Path d={BRAIN} fill="none" stroke={outline} strokeWidth={3} strokeLinejoin="round" />
        <Path d={FOLDS} fill="none" stroke={outline} strokeWidth={2.2} strokeLinecap="round" opacity={0.55} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  // Kept a few pixels inside the box: at the very edge, anti-aliasing would let a thin line of colour show.
  level: { position: "absolute", left: 4, right: 4, bottom: 3 },
  waveRow: { position: "absolute", left: 0, flexDirection: "row" },
});
