import { router } from "expo-router";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { GameButton } from "@/components/GameButton";
import { MasteryBar } from "@/components/MasteryBar";
import { pretty, topicsOf } from "@/lib/bank";
import { useBank } from "@/lib/BankContext";
import { currentStreak, DAILY_BONUS, dailyDone, dueQuestions, mastery, playedToday, weakestTopics } from "@/lib/progress";
import { useProgress } from "@/lib/ProgressContext";
import { colors, fonts, radius, subjectColor } from "@/lib/theme";

export default function Home() {
  const { bank, reload } = useBank();
  const { progress, ready, today } = useProgress();
  const questions = bank?.questions ?? [];
  const subjects = [...new Set(questions.map((q) => q.subject))].sort();
  const due = ready ? dueQuestions(questions, progress, today).length : 0;
  const streak = ready ? currentStreak(progress, today) : 0;
  const weakest = ready ? weakestTopics(questions, progress) : [];

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.logo}>Recall</Text>
        <Text style={styles.tagline}>Pick a subject and see what you still remember.</Text>

        {ready && (
          <View style={styles.stats}>
            <View style={styles.stat}>
              <Text style={[styles.statValue, { color: colors.xp }]}>{progress.xp}</Text>
              <Text style={styles.statLabel}>XP</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{streak}</Text>
              <Text style={styles.statLabel}>{streak === 1 ? "day in a row" : "days in a row"}</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{Object.keys(progress.cards).length}</Text>
              <Text style={styles.statLabel}>questions seen</Text>
            </View>
          </View>
        )}
        {ready && streak > 0 && !playedToday(progress, today) && <Text style={styles.hint}>Answer one question today to keep your streak.</Text>}

        {ready && bank && (
          <View style={styles.review}>
            {due > 0 ? (
              <GameButton label={`Review today: ${due}`} accessibilityLabel={`Review today, ${due} questions due`} onPress={() => router.push({ pathname: "/play", params: { mode: "review" } })} color={colors.ink} edge="#000000" textColor="#FFFFFF">
                <Text style={styles.reviewTitle}>Review today</Text>
                <Text style={styles.reviewMeta}>
                  {due} {due === 1 ? "question is" : "questions are"} due: the ones you missed, and the ones it&apos;s time to check again.
                </Text>
              </GameButton>
            ) : (
              <View style={styles.reviewEmpty}>
                <Text style={styles.reviewEmptyTitle}>Nothing to review today</Text>
                <Text style={styles.muted}>Questions you answer come back here when it&apos;s time to check them again.</Text>
              </View>
            )}
          </View>
        )}

        {ready && bank && bank.questions.length > 0 && (
          <View style={styles.modes}>
            <GameButton
              label="Daily challenge"
              accessibilityLabel={dailyDone(progress, today) ? `Daily challenge done today: ${progress.daily?.score} out of ${progress.daily?.total}` : `Daily challenge: 10 questions, ${DAILY_BONUS} XP bonus`}
              onPress={() => router.push({ pathname: "/play", params: { mode: "daily" } })}
              color={colors.xp}
              edge="#B57F00"
              style={styles.mode}
              faceStyle={styles.modeFace}
            >
              <Text style={styles.modeTitle}>Daily challenge</Text>
              <Text style={styles.modeMeta}>{dailyDone(progress, today) ? `Done: ${progress.daily?.score}/${progress.daily?.total}. New one tomorrow` : `10 questions, +${DAILY_BONUS} XP bonus`}</Text>
            </GameButton>
            <GameButton label="Shuffle" accessibilityLabel="Shuffle: 10 random questions from every subject" onPress={() => router.push({ pathname: "/play", params: { mode: "shuffle" } })} color={colors.card} edge={colors.line} style={styles.mode} faceStyle={styles.modeFace}>
              <Text style={[styles.modeTitle, { color: colors.ink }]}>Shuffle</Text>
              <Text style={[styles.modeMeta, { color: colors.muted }]}>A new random mix every time</Text>
            </GameButton>
          </View>
        )}

        {ready && bank && bank.questions.length > 0 && (
          <GameButton label="Discover" accessibilityLabel="Discover: scroll through facts from your lessons and from Wikipedia" onPress={() => router.push("/feed")} color="#2A2350" edge="#000000" style={{ marginTop: 12 }}>
            <View style={styles.discover}>
              <View style={{ flex: 1 }}>
                <Text style={styles.discoverTitle}>Discover</Text>
                <Text style={styles.discoverMeta}>Swipe through facts from your lessons and from Wikipedia</Text>
              </View>
              <Text style={styles.discoverArrow}>↑</Text>
            </View>
          </GameButton>
        )}

        {!bank ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.ink} />
            <Text style={styles.muted}>Loading your questions…</Text>
          </View>
        ) : subjects.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No questions yet</Text>
            <Text style={styles.muted}>Recall couldn&apos;t reach the lessons site and has nothing saved. Check your connection.</Text>
            <GameButton label="Try again" onPress={reload} style={{ marginTop: 16 }} />
          </View>
        ) : (
          <>
            <Text style={styles.section}>Subjects</Text>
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
                    accessibilityLabel={`${pretty(subject)}: ${qs.length} questions in ${topics} topics, ${Math.round(m * 100)}% mastered`}
                    color={c.main}
                    edge={c.edge}
                    onPress={() => router.push({ pathname: "/subject", params: { s: subject } })}
                    style={styles.tile}
                    faceStyle={styles.tileFace}
                  >
                    <Text style={styles.tileTitle}>{pretty(subject)}</Text>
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
          </>
        )}

        {weakest.length > 0 && (
          <>
            <Text style={styles.section}>Your weakest topics</Text>
            <View style={styles.weakList}>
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
          </>
        )}

        {bank?.from === "cache" && <Text style={[styles.muted, styles.note]}>Offline: playing with the questions saved on this device.</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingBottom: 48, maxWidth: 720, width: "100%", alignSelf: "center" },
  logo: { fontFamily: fonts.display, fontSize: 52, color: colors.ink, letterSpacing: -1.5, marginTop: 8 },
  tagline: { fontFamily: fonts.body, fontSize: 18, color: colors.muted, marginTop: 4, marginBottom: 20 },
  stats: { flexDirection: "row", gap: 10 },
  stat: { flex: 1, backgroundColor: colors.card, borderRadius: radius.card, paddingVertical: 14, paddingHorizontal: 12, borderWidth: 2, borderColor: colors.line },
  statValue: { fontFamily: fonts.display, fontSize: 30, color: colors.ink, letterSpacing: -0.5 },
  statLabel: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.muted },
  hint: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.wrong, marginTop: 10 },
  review: { marginTop: 16 },
  reviewTitle: { fontFamily: fonts.display, fontSize: 26, color: "#FFFFFF" },
  reviewMeta: { fontFamily: fonts.body, fontSize: 15, color: "rgba(255,255,255,0.85)", marginTop: 4, lineHeight: 21 },
  reviewEmpty: { borderRadius: radius.card, borderWidth: 2, borderColor: colors.line, borderStyle: "dashed", padding: 16 },
  reviewEmptyTitle: { fontFamily: fonts.displayBold, fontSize: 19, color: colors.ink, marginBottom: 4 },
  section: { fontFamily: fonts.displayBold, fontSize: 21, color: colors.ink, marginTop: 28, marginBottom: 10 },
  center: { alignItems: "center", gap: 12, paddingVertical: 48 },
  muted: { fontFamily: fonts.body, fontSize: 16, color: colors.muted, lineHeight: 22 },
  empty: { backgroundColor: colors.card, borderRadius: radius.card, padding: 20, marginTop: 20 },
  emptyTitle: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.ink, marginBottom: 6 },
  // Two equal columns; every card has the same height, whatever the length of its text.
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 14 },
  tile: { width: "48.3%" },
  tileFace: { height: 156, justifyContent: "space-between" },
  modes: { flexDirection: "row", gap: 12, marginTop: 14 },
  mode: { flex: 1 },
  modeFace: { height: 112, justifyContent: "space-between" },
  modeTitle: { fontFamily: fonts.display, fontSize: 21, color: "#FFFFFF", letterSpacing: -0.3 },
  modeMeta: { fontFamily: fonts.bodyBold, fontSize: 13, color: "rgba(255,255,255,0.92)", lineHeight: 18 },
  discover: { flexDirection: "row", alignItems: "center", gap: 12 },
  discoverTitle: { fontFamily: fonts.display, fontSize: 24, color: "#FFFFFF" },
  discoverMeta: { fontFamily: fonts.body, fontSize: 14, color: "rgba(255,255,255,0.8)", marginTop: 2 },
  discoverArrow: { fontFamily: fonts.display, fontSize: 30, color: colors.xp },
  tileTitle: { fontFamily: fonts.display, fontSize: 26, color: "#FFFFFF", letterSpacing: -0.5 },
  tileMeta: { fontFamily: fonts.bodyBold, fontSize: 14, color: "rgba(255,255,255,0.88)" },
  tileBar: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 10 },
  tilePct: { fontFamily: fonts.bodyBold, fontSize: 13, color: "#FFFFFF", minWidth: 36, textAlign: "right" },
  weakList: { gap: 4 },
  weakRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  weakName: { fontFamily: fonts.bodyBold, fontSize: 17, color: colors.ink, flex: 1 },
  weakPct: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.wrong },
  note: { marginTop: 20, textAlign: "center" },
});
