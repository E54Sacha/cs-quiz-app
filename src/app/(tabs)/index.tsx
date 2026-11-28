import { router } from "expo-router";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { GameButton } from "@/components/GameButton";
import { useBank } from "@/lib/BankContext";
import { currentStreak, DAILY_BONUS, dailyDone, dueQuestions, playedToday } from "@/lib/progress";
import { useProgress } from "@/lib/ProgressContext";
import { colors, fonts, radius } from "@/lib/theme";

/** Today: only what to do now (review, daily challenge, shuffle). Everything else lives in the other tabs. */
export default function Today() {
  const { bank, reload } = useBank();
  const { progress, ready, today } = useProgress();
  const questions = bank?.questions ?? [];
  const due = ready ? dueQuestions(questions, progress, today).length : 0;
  const streak = ready ? currentStreak(progress, today) : 0;
  const daily = ready && dailyDone(progress, today);

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.logo}>Recall</Text>
          {ready && (
            <View style={styles.pills}>
              <Text style={styles.pill} accessibilityLabel={`${streak} ${streak === 1 ? "day" : "days"} in a row`}>
                {streak} {streak === 1 ? "day" : "days"}
              </Text>
              <Text style={[styles.pill, styles.xpPill]} accessibilityLabel={`${progress.xp} XP`}>
                {progress.xp} XP
              </Text>
            </View>
          )}
        </View>
        {ready && streak > 0 && !playedToday(progress, today) ? (
          <Text style={styles.warn}>Answer one question today to keep your streak.</Text>
        ) : (
          <Text style={styles.tagline}>A few minutes a day keeps it all in your head.</Text>
        )}

        {!bank || !ready ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.ink} />
            <Text style={styles.muted}>Loading your questions…</Text>
          </View>
        ) : questions.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No questions yet</Text>
            <Text style={styles.muted}>Recall couldn&apos;t reach the lessons site and has nothing saved. Check your connection.</Text>
            <GameButton label="Try again" onPress={reload} style={{ marginTop: 16 }} />
          </View>
        ) : (
          <View style={styles.actions}>
            {due > 0 ? (
              <GameButton label={`Review today: ${due}`} accessibilityLabel={`Review today, ${due} questions due`} onPress={() => router.push({ pathname: "/play", params: { mode: "review" } })} color={colors.ink} edge="#000000" faceStyle={styles.bigFace}>
                <Text style={styles.bigKicker}>Start here</Text>
                <Text style={styles.bigTitle}>Review today</Text>
                <Text style={styles.bigMeta}>
                  {due} {due === 1 ? "question is" : "questions are"} due: the ones you missed, and the ones it&apos;s time to check again.
                </Text>
              </GameButton>
            ) : (
              <View style={styles.reviewEmpty}>
                <Text style={styles.reviewEmptyTitle}>Nothing to review today</Text>
                <Text style={styles.muted}>Questions you answer come back here when it&apos;s time to check them again.</Text>
              </View>
            )}

            <GameButton
              label="Daily challenge"
              accessibilityLabel={daily ? `Daily challenge done today: ${progress.daily?.score} out of ${progress.daily?.total}` : `Daily challenge: 10 questions, ${DAILY_BONUS} XP bonus`}
              onPress={() => router.push({ pathname: "/play", params: { mode: "daily" } })}
              color={colors.xp}
              edge="#B57F00"
              faceStyle={styles.cardFace}
            >
              <Text style={styles.cardTitle}>Daily challenge</Text>
              <Text style={styles.cardMeta}>{daily ? `Done today: ${progress.daily?.score}/${progress.daily?.total}. A new one tomorrow` : `10 questions from every subject, +${DAILY_BONUS} XP bonus`}</Text>
            </GameButton>

            <GameButton label="Shuffle" accessibilityLabel="Shuffle: 10 random questions from every subject" onPress={() => router.push({ pathname: "/play", params: { mode: "shuffle" } })} faceStyle={styles.cardFace}>
              <Text style={[styles.cardTitle, { color: colors.ink }]}>Shuffle</Text>
              <Text style={[styles.cardMeta, { color: colors.muted }]}>10 random questions, a new mix every time</Text>
            </GameButton>
          </View>
        )}

        {bank?.from === "cache" && <Text style={[styles.muted, styles.note]}>Offline: playing with the questions saved on this device.</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingBottom: 40, maxWidth: 720, width: "100%", alignSelf: "center" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 8 },
  logo: { fontFamily: fonts.display, fontSize: 44, color: colors.ink, letterSpacing: -1.5 },
  pills: { flexDirection: "row", gap: 8 },
  pill: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.ink, backgroundColor: colors.card, borderWidth: 2, borderColor: colors.line, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, overflow: "hidden" },
  xpPill: { color: "#8A6100", borderColor: "#F2D27A", backgroundColor: "#FFF4D1" },
  tagline: { fontFamily: fonts.body, fontSize: 17, color: colors.muted, marginTop: 6, marginBottom: 22 },
  warn: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.wrong, marginTop: 6, marginBottom: 22 },
  center: { alignItems: "center", gap: 12, paddingVertical: 48 },
  muted: { fontFamily: fonts.body, fontSize: 16, color: colors.muted, lineHeight: 22 },
  empty: { backgroundColor: colors.card, borderRadius: radius.card, padding: 20 },
  emptyTitle: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.ink, marginBottom: 6 },
  actions: { gap: 10 },
  bigFace: { paddingVertical: 22 },
  bigKicker: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.xp },
  bigTitle: { fontFamily: fonts.display, fontSize: 30, color: "#FFFFFF", marginTop: 2 },
  bigMeta: { fontFamily: fonts.body, fontSize: 15, color: "rgba(255,255,255,0.85)", marginTop: 6, lineHeight: 21 },
  reviewEmpty: { borderRadius: radius.card, borderWidth: 2, borderColor: colors.line, borderStyle: "dashed", padding: 18, marginBottom: 6 },
  reviewEmptyTitle: { fontFamily: fonts.displayBold, fontSize: 20, color: colors.ink, marginBottom: 4 },
  cardFace: { paddingVertical: 18 },
  cardTitle: { fontFamily: fonts.display, fontSize: 24, color: "#FFFFFF", letterSpacing: -0.3 },
  cardMeta: { fontFamily: fonts.bodyBold, fontSize: 14, color: "rgba(255,255,255,0.92)", marginTop: 4, lineHeight: 19 },
  note: { marginTop: 20, textAlign: "center" },
});
