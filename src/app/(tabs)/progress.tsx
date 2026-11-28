import { router } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { GameButton } from "@/components/GameButton";
import { MasteryBar } from "@/components/MasteryBar";
import { pretty } from "@/lib/bank";
import { useBank } from "@/lib/BankContext";
import { currentStreak, mastery, weakestTopics } from "@/lib/progress";
import { useProgress } from "@/lib/ProgressContext";
import { colors, fonts, radius, subjectColor } from "@/lib/theme";

/** Everything about how you're doing: totals, mastery per subject, weakest topics. */
export default function ProgressScreen() {
  const { bank } = useBank();
  const { progress, ready, today } = useProgress();
  const questions = bank?.questions ?? [];
  const subjects = [...new Set(questions.map((q) => q.subject))].sort();
  const cards = Object.values(progress.cards);
  const answered = cards.reduce((s, c) => s + c.seen, 0);
  const right = cards.reduce((s, c) => s + c.right, 0);
  const weakest = ready ? weakestTopics(questions, progress, 5) : [];

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Progress</Text>

        <View style={styles.stats}>
          <Stat value={String(progress.xp)} label="XP" color={colors.xp} />
          <Stat value={String(ready ? currentStreak(progress, today) : 0)} label="days in a row" />
          <Stat value={String(cards.length)} label="questions seen" />
          <Stat value={answered ? `${Math.round((right / answered) * 100)}%` : "–"} label="right answers" />
        </View>

        <Text style={styles.section}>Mastery by subject</Text>
        <Text style={styles.help}>A question counts fully once you&apos;ve got it right over several days.</Text>
        <View style={styles.box}>
          {subjects.map((subject) => {
            const m = mastery(
              questions.filter((q) => q.subject === subject),
              progress,
            );
            const c = subjectColor(subject);
            return (
              <View key={subject} style={styles.masteryRow}>
                <Text style={styles.masteryName}>{pretty(subject)}</Text>
                <View style={{ flex: 1 }}>
                  <MasteryBar value={m} color={c.main} track={colors.line} />
                </View>
                <Text style={styles.masteryPct}>{Math.round(m * 100)}%</Text>
              </View>
            );
          })}
          {subjects.length === 0 && <Text style={styles.help}>No questions loaded yet.</Text>}
        </View>

        <Text style={styles.section}>Your weakest topics</Text>
        {weakest.length === 0 ? (
          <Text style={styles.help}>Play a few rounds and the topics you find hardest will show up here.</Text>
        ) : (
          <View style={{ gap: 4 }}>
            {weakest.map((t) => (
              <GameButton
                key={`${t.subject}/${t.topic}`}
                label={pretty(t.topic)}
                accessibilityLabel={`${pretty(t.topic)}: ${Math.round(t.accuracy * 100)}% right so far. Practise it`}
                onPress={() => router.push({ pathname: "/play", params: { subject: t.subject, topic: t.topic } })}
              >
                <View style={styles.weakRow}>
                  <View style={[styles.dot, { backgroundColor: subjectColor(t.subject).main }]} />
                  <Text style={styles.weakName}>{pretty(t.topic)}</Text>
                  <Text style={styles.weakPct}>{Math.round(t.accuracy * 100)}% right</Text>
                </View>
              </GameButton>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ value, label, color = colors.ink }: { value: string; label: string; color?: string }) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingBottom: 40, maxWidth: 720, width: "100%", alignSelf: "center" },
  title: { fontFamily: fonts.display, fontSize: 40, color: colors.ink, letterSpacing: -1, marginTop: 8, marginBottom: 16 },
  stats: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 10 },
  stat: { width: "48.5%", backgroundColor: colors.card, borderRadius: radius.card, paddingVertical: 14, paddingHorizontal: 14, borderWidth: 2, borderColor: colors.line },
  statValue: { fontFamily: fonts.display, fontSize: 30, letterSpacing: -0.5 },
  statLabel: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.muted },
  section: { fontFamily: fonts.displayBold, fontSize: 21, color: colors.ink, marginTop: 28, marginBottom: 4 },
  help: { fontFamily: fonts.body, fontSize: 15, color: colors.muted, lineHeight: 21, marginBottom: 10 },
  box: { backgroundColor: colors.card, borderRadius: radius.card, borderWidth: 2, borderColor: colors.line, padding: 16, gap: 14 },
  masteryRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  masteryName: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.ink, width: 92 },
  masteryPct: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.muted, width: 40, textAlign: "right" },
  weakRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  weakName: { fontFamily: fonts.bodyBold, fontSize: 17, color: colors.ink, flex: 1 },
  weakPct: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.wrong },
});
