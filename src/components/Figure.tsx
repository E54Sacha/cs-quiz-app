import { StyleSheet, View } from "react-native";
import { SvgXml } from "react-native-svg";

/** The optional picture of a question (an inline SVG written by the tutor). */
export function Figure({ svg }: { svg: string }) {
  return (
    <View style={styles.wrap} accessibilityRole="image" accessibilityLabel="Figure for this question">
      <SvgXml xml={svg} width="100%" height={180} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: "#FFFFFF", borderRadius: 16, padding: 10, marginTop: 14 },
});
