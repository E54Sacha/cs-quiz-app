import * as WebBrowser from "expo-web-browser";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts, radius } from "@/lib/theme";

/** "Read the lesson" under a question: opens the tutor lesson it comes from (in-app browser on the phone). */
export function LessonLink({ title, url, color }: { title: string; url?: string; color: string }) {
  if (!url) return null;
  return (
    <Pressable
      onPress={() => WebBrowser.openBrowserAsync(url).catch(() => {})}
      accessibilityRole="link"
      accessibilityLabel={`Read the lesson: ${title}`}
      style={({ pressed }) => [styles.wrap, pressed && { opacity: 0.7 }]}
    >
      <View style={[styles.icon, { backgroundColor: color }]}>
        <Text style={styles.iconText}>?</Text>
      </View>
      <View style={styles.text}>
        <Text style={styles.label}>Not sure? Read the lesson</Text>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
      </View>
      <Text style={[styles.arrow, { color }]}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 22, padding: 12, borderRadius: radius.card, backgroundColor: "rgba(255,255,255,0.75)", borderWidth: 2, borderColor: colors.line },
  icon: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  iconText: { fontFamily: fonts.display, fontSize: 18, color: "#FFFFFF" },
  text: { flex: 1 },
  label: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.muted },
  title: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.ink },
  arrow: { fontFamily: fonts.display, fontSize: 30, marginTop: -4 },
});
