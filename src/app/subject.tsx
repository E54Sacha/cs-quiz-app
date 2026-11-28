import { router, useLocalSearchParams } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { GameButton } from "@/components/GameButton";
import { MasteryBar } from "@/components/MasteryBar";
import { pretty, topicsOf } from "@/lib/bank";
import { useBank } from "@/lib/BankContext";
import { mastery } from "@/lib/progress";
import { useProgress } from "@/lib/ProgressContext";
import { colors, fonts, subjectColor } from "@/lib/theme";

export default function Subject() {
  const { s = "" } = useLocalSearchParams<{ s?: string }>();
  const { bank } = useBank();
  const { progress } = useProgress();
  const c = subjectColor(s);
  const topics = bank ? topicsOf(bank.questions, s) : [];

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: c.main }]} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace("/subjects"))} accessibilityRole="button" hitSlop={12}>
          <Text style={styles.back}>‹ Subjects</Text>
        </Pressable>
        <Text style={styles.title}>{pretty(s)}</Text>
        {bank?.subjects[s] && <Text style={styles.description}>{describe(bank.subjects[s])}</Text>}
      </View>
      <ScrollView style={styles.sheet} contentContainerStyle={styles.list}>
        <Text style={styles.heading}>Choose a topic</Text>
        {topics.map(({ topic, count }) => {
          const m = Math.round(mastery(bank?.questions.filter((q) => q.subject === s && q.topic === topic) ?? [], progress) * 100);
          return (
          <GameButton
            key={topic}
            label={pretty(topic)}
            accessibilityLabel={`${pretty(topic)}, ${count} questions, ${m}% mastered`}
            onPress={() => router.push({ pathname: "/play", params: { subject: s, topic } })}
          >
            <View style={styles.row}>
              <Text style={styles.topic}>{pretty(topic)}</Text>
              <Text style={[styles.count, { color: c.edge, backgroundColor: c.soft }]}>{count}</Text>
            </View>
            <View style={styles.barRow}>
              <View style={{ flex: 1 }}>
                <MasteryBar value={m / 100} color={c.main} track={colors.line} />
              </View>
              <Text style={styles.pct}>{m}% mastered</Text>
            </View>
          </GameButton>
          );
        })}
        {bank && topics.length === 0 && <Text style={styles.muted}>No questions for this subject yet.</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24, maxWidth: 720, width: "100%", alignSelf: "center" },
  back: { fontFamily: fonts.bodyBold, fontSize: 17, color: "rgba(255,255,255,0.9)" },
  title: { fontFamily: fonts.display, fontSize: 44, color: "#FFFFFF", letterSpacing: -1, marginTop: 14 },
  description: { fontFamily: fonts.body, fontSize: 17, color: "rgba(255,255,255,0.9)", marginTop: 4 },
  sheet: { flex: 1, backgroundColor: colors.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  list: { padding: 20, gap: 10, paddingBottom: 48, maxWidth: 720, width: "100%", alignSelf: "center" },
  heading: { fontFamily: fonts.displayBold, fontSize: 20, color: colors.ink, marginBottom: 4 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  topic: { fontFamily: fonts.bodyBold, fontSize: 18, color: colors.ink, flexShrink: 1 },
  count: { fontFamily: fonts.bodyBold, fontSize: 15, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, overflow: "hidden" },
  muted: { fontFamily: fonts.body, fontSize: 16, color: colors.muted },
  barRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 10 },
  pct: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.muted },
});

/** "Computer science: programming, tools…" → "Programming, tools…" */
function describe(text: string): string {
  const part = (text.split(":")[1] ?? text).trim();
  return part.charAt(0).toUpperCase() + part.slice(1);
}
