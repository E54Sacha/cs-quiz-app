import { router } from "expo-router";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { GameButton } from "@/components/GameButton";
import { MasteryBar } from "@/components/MasteryBar";
import { pretty, topicsOf } from "@/lib/bank";
import { useBank } from "@/lib/BankContext";
import { mastery } from "@/lib/progress";
import { useProgress } from "@/lib/ProgressContext";
import { colors, fonts, subjectColor } from "@/lib/theme";

/** Every subject as an equal-sized card; tap one to pick a topic. */
export default function Subjects() {
  const { bank } = useBank();
  const { progress } = useProgress();
  const questions = bank?.questions ?? [];
  const subjects = [...new Set(questions.map((q) => q.subject))].sort();

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Subjects</Text>
        <Text style={styles.tagline}>Pick a subject, then a topic.</Text>
        {!bank ? (
          <ActivityIndicator color={colors.ink} style={{ marginTop: 40 }} />
        ) : (
          <View style={styles.grid}>
            {subjects.map((subject) => {
              const c = subjectColor(subject);
              const qs = questions.filter((q) => q.subject === subject);
              const topics = topicsOf(questions, subject).length;
              const m = mastery(qs, progress);
              return (
                <GameButton
                  key={subject}
                  label={pretty(subject)}
                  accessibilityLabel={`${pretty(subject)}: ${qs.length} questions in ${topics} ${topics === 1 ? "topic" : "topics"}, ${Math.round(m * 100)}% mastered`}
                  color={c.main}
                  edge={c.edge}
                  onPress={() => router.push({ pathname: "/subject", params: { s: subject } })}
                  style={styles.tile}
                  faceStyle={styles.tileFace}
                >
                  {/* Long names ("General knowledge") get a smaller size so they don't break in the middle of a word. */}
                  <Text style={[styles.tileTitle, pretty(subject).length > 10 && styles.tileTitleLong]} numberOfLines={2}>
                    {pretty(subject)}
                  </Text>
                  <Text style={styles.tileMeta}>
                    {qs.length} questions, {topics} {topics === 1 ? "topic" : "topics"}
                  </Text>
                  <View style={styles.tileBar}>
                    <View style={{ flex: 1 }}>
                      <MasteryBar value={m} color="#FFFFFF" />
                    </View>
                    <Text style={styles.tilePct}>{Math.round(m * 100)}%</Text>
                  </View>
                </GameButton>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingBottom: 40, maxWidth: 720, width: "100%", alignSelf: "center" },
  title: { fontFamily: fonts.display, fontSize: 40, color: colors.ink, letterSpacing: -1, marginTop: 8 },
  tagline: { fontFamily: fonts.body, fontSize: 17, color: colors.muted, marginTop: 4, marginBottom: 20 },
  // Two equal columns; every card has the same height, whatever the length of its text.
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 14 },
  tile: { width: "48.3%" },
  tileFace: { height: 156, justifyContent: "space-between" },
  tileTitle: { fontFamily: fonts.display, fontSize: 26, color: "#FFFFFF", letterSpacing: -0.5 },
  tileTitleLong: { fontSize: 20, lineHeight: 23 },
  tileMeta: { fontFamily: fonts.bodyBold, fontSize: 14, color: "rgba(255,255,255,0.88)" },
  tileBar: { flexDirection: "row", alignItems: "center", gap: 8 },
  tilePct: { fontFamily: fonts.bodyBold, fontSize: 13, color: "#FFFFFF", minWidth: 36, textAlign: "right" },
});
