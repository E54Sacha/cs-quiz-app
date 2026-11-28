import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Figure } from "@/components/Figure";
import { GameButton } from "@/components/GameButton";
import { pretty } from "@/lib/bank";
import { useBank } from "@/lib/BankContext";
import { buildSession, isRight } from "@/lib/session";
import { colors, fonts, radius, subjectColor } from "@/lib/theme";
import type { Question } from "@/lib/types";

const feel = (right: boolean) => {
  if (Platform.OS === "web") return;
  Haptics.notificationAsync(right ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error).catch(() => {});
};

export default function Play() {
  const { subject = "", topic = "" } = useLocalSearchParams<{ subject?: string; topic?: string }>();
  const { bank } = useBank();
  const c = subjectColor(subject);
  const [round, setRound] = useState(0); // bumping it starts a new session
  const session = useMemo(() => (bank ? buildSession(bank.questions, subject, topic) : []), [bank, subject, topic, round]); // eslint-disable-line react-hooks/exhaustive-deps
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<boolean | number | null>(null);
  const [score, setScore] = useState(0);

  const question = session[index];
  const done = bank !== null && index >= session.length;

  function answer(value: boolean | number) {
    if (picked !== null || !question) return;
    const right = isRight(question, value);
    setPicked(value);
    if (right) setScore((s) => s + 1);
    feel(right);
  }

  function next() {
    setPicked(null);
    setIndex((i) => i + 1);
  }

  function restart() {
    setRound((r) => r + 1);
    setIndex(0);
    setPicked(null);
    setScore(0);
  }

  const leave = () => (router.canGoBack() ? router.back() : router.replace("/"));

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.top}>
        <Pressable onPress={leave} accessibilityRole="button" accessibilityLabel="Quit this session" hitSlop={12}>
          <Text style={styles.quit}>✕</Text>
        </Pressable>
        <View style={styles.track} accessibilityLabel={`Question ${Math.min(index + 1, session.length)} of ${session.length}`}>
          <View style={[styles.fill, { backgroundColor: c.main, width: `${session.length ? (Math.min(index + (picked !== null ? 1 : 0), session.length) / session.length) * 100 : 0}%` }]} />
        </View>
        <Text style={styles.topicLabel} numberOfLines={1}>
          {pretty(topic)}
        </Text>
      </View>

      {done ? (
        <Summary score={score} total={session.length} color={c} onAgain={restart} onLeave={leave} />
      ) : question ? (
        <ScrollView contentContainerStyle={styles.body}>
          <Text style={styles.kind}>{question.type === "true_false" ? "True or false?" : "Pick one"}</Text>
          <Text style={styles.question}>{question.question}</Text>
          {question.figure && <Figure svg={question.figure} />}

          <View style={styles.answers}>
            {question.type === "true_false"
              ? [true, false].map((value) => (
                  <AnswerCard key={String(value)} label={value ? "True" : "False"} value={value} question={question} picked={picked} onPick={answer} />
                ))
              : question.type === "multiple_choice"
                ? question.options.map((option, i) => <AnswerCard key={i} label={option} value={i} question={question} picked={picked} onPick={answer} />)
                : null}
          </View>

          {picked !== null && (
            <View style={[styles.feedback, { backgroundColor: isRight(question, picked) ? colors.rightSoft : colors.wrongSoft }]} accessibilityLiveRegion="polite">
              <Text style={[styles.verdict, { color: isRight(question, picked) ? colors.right : colors.wrong }]}>{isRight(question, picked) ? "Right!" : "Not quite"}</Text>
              <Text style={styles.explanation}>{question.explanation}</Text>
              <GameButton label={index + 1 < session.length ? "Next question" : "See my score"} onPress={next} color={c.main} edge={c.edge} textColor="#FFFFFF" style={{ marginTop: 14 }} />
            </View>
          )}
        </ScrollView>
      ) : bank ? (
        <View style={styles.body}>
          <Text style={styles.question}>No playable questions in this topic yet.</Text>
          <GameButton label="Back" onPress={leave} style={{ marginTop: 16 }} />
        </View>
      ) : (
        <View style={styles.body}>
          <Text style={styles.kind}>Loading…</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

function AnswerCard({ label, value, question, picked, onPick }: { label: string; value: boolean | number; question: Question; picked: boolean | number | null; onPick: (v: boolean | number) => void }) {
  const answered = picked !== null;
  const correct = isRight(question, value);
  const chosen = picked === value;
  // After answering: the right answer turns green, a wrong pick turns red, the rest fade.
  const face = !answered ? colors.card : correct ? colors.right : chosen ? colors.wrong : colors.card;
  const edge = !answered ? colors.line : correct ? "#0C7A4D" : chosen ? "#B02236" : colors.line;
  const text = answered && (correct || chosen) ? "#FFFFFF" : colors.ink;
  return (
    <GameButton
      label={label}
      onPress={() => onPick(value)}
      disabled={answered && !correct && !chosen}
      color={face}
      edge={edge}
      textColor={text}
      accessibilityLabel={answered ? `${label}${correct ? ", right answer" : chosen ? ", your answer, wrong" : ""}` : label}
    />
  );
}

function Summary({ score, total, color, onAgain, onLeave }: { score: number; total: number; color: { main: string; edge: string; soft: string }; onAgain: () => void; onLeave: () => void }) {
  const ratio = total ? score / total : 0;
  const message = ratio === 1 ? "Perfect round!" : ratio >= 0.7 ? "Nicely done." : ratio >= 0.4 ? "Getting there." : "Worth another go.";
  return (
    <View style={styles.body}>
      <View style={[styles.scoreCard, { backgroundColor: color.main }]}>
        <Text style={styles.scoreBig}>
          {score}/{total}
        </Text>
        <Text style={styles.scoreMsg}>{message}</Text>
      </View>
      <GameButton label="Play again" onPress={onAgain} color={color.main} edge={color.edge} textColor="#FFFFFF" style={{ marginTop: 18 }} />
      <GameButton label="Choose another topic" onPress={onLeave} style={{ marginTop: 10 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  top: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 20, paddingTop: 8, maxWidth: 720, width: "100%", alignSelf: "center" },
  quit: { fontFamily: fonts.bodyBold, fontSize: 22, color: colors.muted },
  track: { flex: 1, height: 14, borderRadius: 999, backgroundColor: colors.line, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 999 },
  topicLabel: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.muted, maxWidth: 120 },
  body: { padding: 20, paddingBottom: 48, maxWidth: 720, width: "100%", alignSelf: "center" },
  kind: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.muted, textTransform: "none", marginTop: 8 },
  question: { fontFamily: fonts.displayBold, fontSize: 24, lineHeight: 31, color: colors.ink, marginTop: 6 },
  answers: { gap: 6, marginTop: 20 },
  feedback: { borderRadius: radius.card, padding: 18, marginTop: 18 },
  verdict: { fontFamily: fonts.display, fontSize: 24 },
  explanation: { fontFamily: fonts.body, fontSize: 17, lineHeight: 24, color: colors.ink, marginTop: 6 },
  scoreCard: { borderRadius: radius.card, padding: 28, alignItems: "center", marginTop: 24 },
  scoreBig: { fontFamily: fonts.display, fontSize: 72, color: "#FFFFFF", letterSpacing: -2 },
  scoreMsg: { fontFamily: fonts.bodyBold, fontSize: 20, color: "#FFFFFF", marginTop: 4 },
});
