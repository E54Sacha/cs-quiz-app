import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { useEffect, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import Animated, { FadeIn, FadeInDown, useAnimatedStyle, useSharedValue, withSequence, withTiming } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { Burst } from "@/components/Burst";
import { FloatingShapes } from "@/components/FloatingShapes";
import { LessonLink } from "@/components/LessonLink";

import { Figure } from "@/components/Figure";
import { GameButton } from "@/components/GameButton";
import { pretty } from "@/lib/bank";
import { useBank } from "@/lib/BankContext";
import { fetchThemeQuiz } from "@/lib/gk";
import { DAILY_BONUS, XP_RIGHT, XP_WRONG } from "@/lib/progress";
import { useProgress } from "@/lib/ProgressContext";
import { buildDaily, buildReview, buildSession, buildShuffle, isRight, type Answer } from "@/lib/session";
import { colors, fonts, radius, subjectColor, themeColor } from "@/lib/theme";
import type { Question } from "@/lib/types";

const KIND: Record<Question["type"], string> = {
  true_false: "True or false?",
  multiple_choice: "Pick one",
  fill_blank: "Fill in the blank",
  open: "Think of your answer, then check",
};

const feel = (right: boolean) => {
  if (Platform.OS === "web") return;
  Haptics.notificationAsync(right ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error).catch(() => {});
};

export default function Play() {
  const { subject = "", topic = "", mode, theme = "" } = useLocalSearchParams<{ subject?: string; topic?: string; mode?: string; theme?: string }>();
  // "gk": the automatic "Guess what it is" quiz of a general-knowledge theme (questions fetched from Wikipedia).
  const gk = mode === "gk";
  // Topic rounds have a subject; review, daily and shuffle mix every subject.
  const mixed = mode === "review" || mode === "daily" || mode === "shuffle";
  const review = mode === "review";
  const { bank } = useBank();
  const { progress, ready, record, finishDaily, today } = useProgress();
  const shake = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));
  // The questions are picked once when the session starts (answering must not reshuffle them).
  const [session, setSession] = useState<Question[] | null>(null);
  const [index, setIndex] = useState(0);
  const [given, setGiven] = useState<Answer | null>(null);
  const [score, setScore] = useState(0);
  const [xp, setXp] = useState(0);
  const [round, setRound] = useState(0); // bumped by "Play again" to fetch a new general-knowledge quiz
  const [gkFailed, setGkFailed] = useState(false);

  useEffect(() => {
    if (!gk) return;
    let alive = true;
    fetchThemeQuiz(theme)
      .then((qs) => alive && setSession(qs))
      .catch(() => alive && setGkFailed(true));
    return () => {
      alive = false;
    };
  }, [gk, theme, round]);

  if (session === null && bank && ready && !gk) {
    const all = bank.questions;
    setSession(
      mode === "review" ? buildReview(all, progress, today)
      : mode === "daily" ? buildDaily(all, today)
      : mode === "shuffle" ? buildShuffle(all)
      : buildSession(all, subject, topic, progress, today),
    );
  }

  const list = session ?? [];
  const question = list[index];
  const done = session !== null && index >= list.length;
  const shownSubject = gk ? theme : mixed ? (question?.subject ?? "cs") : subject;
  const c = gk ? themeColor(theme) : subjectColor(shownSubject);

  // Finishing the daily challenge gives its bonus (once a day: recordDaily ignores a second time).
  useEffect(() => {
    if (done && mode === "daily" && list.length > 0) finishDaily(score, list.length);
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  const right = question && given !== null ? isRight(question, given) : false;

  function answer(value: Answer) {
    if (given !== null || !question) return;
    const ok = isRight(question, value);
    setGiven(value);
    record(question.id, ok);
    if (ok) setScore((s) => s + 1);
    setXp((x) => x + (ok ? XP_RIGHT : XP_WRONG));
    feel(ok);
    if (!ok) shake.set(withSequence(withTiming(-10, { duration: 50 }), withTiming(10, { duration: 70 }), withTiming(-8, { duration: 70 }), withTiming(6, { duration: 70 }), withTiming(0, { duration: 50 }))); // .set(): the React Compiler-friendly way to change a shared value
  }

  function next() {
    setGiven(null);
    setIndex((i) => i + 1);
  }

  function restart() {
    setSession(null); // picked again on the next render (or fetched again for general knowledge), with the updated progress
    if (gk) setRound((r) => r + 1);
    setIndex(0);
    setGiven(null);
    setScore(0);
    setXp(0);
  }

  const leave = () => (router.canGoBack() ? router.back() : router.replace("/" as Href));
  const answered = Math.min(index + (given !== null ? 1 : 0), list.length);

  return (
    <SafeAreaView style={styles.screen}>
      {!done && <FloatingShapes key={shownSubject} subject={shownSubject} color={c.main} />}
      <View style={styles.top}>
        <Pressable onPress={leave} accessibilityRole="button" accessibilityLabel="Quit this session" hitSlop={12}>
          <Text style={styles.quit}>✕</Text>
        </Pressable>
        <View style={styles.track} accessibilityLabel={`${answered} of ${list.length} answered`}>
          <View style={[styles.fill, { backgroundColor: c.main, width: `${list.length ? (answered / list.length) * 100 : 0}%` }]} />
        </View>
        <Text style={styles.topicLabel} numberOfLines={1}>
          {mode === "review" ? "Review" : mode === "daily" ? "Daily" : mode === "shuffle" ? "Shuffle" : gk ? theme : pretty(topic)}
        </Text>
      </View>

      {done && list.length > 0 ? (
        <Summary score={score} total={list.length} xp={xp + (mode === "daily" && progress.daily?.day === today && progress.daily.total === list.length ? DAILY_BONUS : 0)} mode={mode} color={c} onAgain={restart} onLeave={leave} />
      ) : question ? (
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <Animated.View key={question.id} entering={FadeInDown.duration(380)}>
            {mixed && <Text style={[styles.from, { color: c.edge }]}>{`${pretty(question.subject)}: ${pretty(question.topic)}`}</Text>}
            <Text style={styles.kind}>{gk ? "Guess what it is" : KIND[question.type]}</Text>
            {/* Long questions (like the Wikipedia ones) get a smaller size so the answers stay on screen. */}
            <Text style={[styles.question, question.question.length > 160 && styles.questionLong]}>{question.question}</Text>
            {question.figure && <Figure svg={question.figure} />}
          </Animated.View>

          <Animated.View style={shakeStyle}>
            <AnswerArea key={question.id} question={question} given={given} onAnswer={answer} color={c} />
          </Animated.View>
          {given !== null && right && <Burst key={`burst-${question.id}`} colors={[c.main, colors.xp, colors.right, "#FFFFFF"]} />}

          {given !== null && (
            <Animated.View entering={FadeIn.duration(250)} style={[styles.feedback, { backgroundColor: right ? colors.rightSoft : colors.wrongSoft }]} accessibilityLiveRegion="polite">
              <Text style={[styles.verdict, { color: right ? colors.right : colors.wrong }]}>{verdict(question, right)}</Text>
              {question.type === "fill_blank" && !right && <Text style={styles.expected}>Answer: {question.answer}</Text>}
              <Text style={styles.explanation}>{question.explanation}</Text>
              <GameButton label={index + 1 < list.length ? "Next question" : "See my score"} onPress={next} color={c.main} edge={c.edge} textColor="#FFFFFF" style={{ marginTop: 14 }} />
            </Animated.View>
          )}

          {/* A Wikipedia article's title can be the answer ("Jupiter"): for general knowledge, show the link only once answered. */}
          {(question.subject !== "general-knowledge" || given !== null) && <LessonLink title={question.lessonTitle} url={question.source} color={c.main} />}
        </ScrollView>
      ) : session !== null ? (
        <View style={styles.body}>
          <Text style={styles.question}>{review ? "Nothing to review today. Come back tomorrow, or practise a topic." : mixed ? "No questions loaded yet." : gk ? "Couldn't load questions for this theme. Check your connection." : "No questions in this topic yet."}</Text>
          <GameButton label="Back" onPress={leave} style={{ marginTop: 16 }} />
        </View>
      ) : gkFailed ? (
        <View style={styles.body}>
          <Text style={styles.question}>Couldn&apos;t reach Wikipedia. Check your connection and try again.</Text>
          <GameButton label="Back" onPress={leave} style={{ marginTop: 16 }} />
        </View>
      ) : (
        <View style={styles.body}>
          <Text style={styles.kind}>{gk ? `Preparing a ${theme} quiz…` : "Loading…"}</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

function verdict(question: Question, right: boolean): string {
  if (question.type === "open") return right ? "Nice, you knew it" : "Now you know it";
  return right ? "Right!" : "Not quite";
}

type Color = { main: string; edge: string; soft: string };

/** The answer controls for each kind of question. */
function AnswerArea({ question, given, onAnswer, color }: { question: Question; given: Answer | null; onAnswer: (a: Answer) => void; color: Color }) {
  const [typed, setTyped] = useState("");
  const [revealed, setRevealed] = useState(false);

  switch (question.type) {
    case "true_false":
      return (
        <View style={styles.answers}>
          {[true, false].map((value, i) => (
            <Animated.View key={String(value)} entering={FadeInDown.delay(140 + i * 80).duration(320)}>
              <ChoiceCard label={value ? "True" : "False"} value={value} question={question} given={given} onPick={onAnswer} />
            </Animated.View>
          ))}
        </View>
      );
    case "multiple_choice":
      return (
        <View style={styles.answers}>
          {question.options.map((option, i) => (
            <Animated.View key={i} entering={FadeInDown.delay(140 + i * 80).duration(320)}>
              <ChoiceCard label={option} value={i} question={question} given={given} onPick={onAnswer} />
            </Animated.View>
          ))}
        </View>
      );
    case "fill_blank":
      return (
        <View style={styles.answers}>
          <TextInput
            value={typed}
            onChangeText={setTyped}
            onSubmitEditing={() => typed.trim() && onAnswer(typed)}
            editable={given === null}
            placeholder="Type the missing word"
            placeholderTextColor={colors.muted}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="done"
            accessibilityLabel="Your answer"
            style={[styles.input, given !== null && { borderColor: isRight(question, given) ? colors.right : colors.wrong }]}
          />
          {given === null && <GameButton label="Check" onPress={() => onAnswer(typed)} disabled={!typed.trim()} color={color.main} edge={color.edge} textColor="#FFFFFF" />}
        </View>
      );
    case "open":
      return (
        <View style={styles.answers}>
          {!revealed ? (
            <GameButton label="Show the answer" onPress={() => setRevealed(true)} color={color.main} edge={color.edge} textColor="#FFFFFF" />
          ) : (
            <>
              <View style={[styles.modelAnswer, { borderColor: color.main }]}>
                <Text style={styles.modelLabel}>Answer</Text>
                <Text style={styles.modelText}>{question.answer}</Text>
              </View>
              {given === null && (
                <View style={styles.selfGrade}>
                  <GameButton label="I knew it" onPress={() => onAnswer(true)} color={colors.right} edge="#0C7A4D" textColor="#FFFFFF" style={{ flex: 1 }} />
                  <GameButton label="Not yet" onPress={() => onAnswer(false)} style={{ flex: 1 }} />
                </View>
              )}
            </>
          )}
        </View>
      );
  }
}

function ChoiceCard({ label, value, question, given, onPick }: { label: string; value: boolean | number; question: Question; given: Answer | null; onPick: (v: Answer) => void }) {
  const answered = given !== null;
  const correct = isRight(question, value);
  const chosen = given === value;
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

function Summary({ score, total, xp, mode, color, onAgain, onLeave }: { score: number; total: number; xp: number; mode?: string; color: Color; onAgain: () => void; onLeave: () => void }) {
  const review = mode === "review";
  const daily = mode === "daily";
  const ratio = total ? score / total : 0;
  const message = ratio === 1 ? "Perfect round!" : ratio >= 0.7 ? "Nicely done." : ratio >= 0.4 ? "Getting there." : "Worth another go.";
  return (
    <View style={styles.body}>
      <View style={[styles.scoreCard, { backgroundColor: color.main }]}>
        <Text style={styles.scoreBig}>
          {score}/{total}
        </Text>
        <Text style={styles.scoreMsg}>{message}</Text>
        <Text style={styles.scoreXp}>+{xp} XP</Text>
      </View>
      <Text style={styles.summaryNote}>Missed questions come back in tomorrow&apos;s review; the ones you knew come back later.</Text>
      {daily && <Text style={styles.summaryNote}>Daily challenge done: +{DAILY_BONUS} XP bonus. A new one tomorrow.</Text>}
      {!review && !daily && <GameButton label={mode === "shuffle" ? "Shuffle again" : "Play again"} onPress={onAgain} color={color.main} edge={color.edge} textColor="#FFFFFF" style={{ marginTop: 16 }} />}
      <GameButton label={review || daily || mode === "shuffle" ? "Back home" : "Choose another topic"} onPress={onLeave} style={{ marginTop: 10 }} />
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
  from: { fontFamily: fonts.bodyBold, fontSize: 14, marginTop: 8 },
  kind: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.muted, marginTop: 8 },
  question: { fontFamily: fonts.displayBold, fontSize: 24, lineHeight: 31, color: colors.ink, marginTop: 6 },
  questionLong: { fontSize: 19, lineHeight: 26 },
  answers: { gap: 6, marginTop: 20 },
  input: { fontFamily: fonts.bodyBold, fontSize: 20, color: colors.ink, backgroundColor: colors.card, borderRadius: radius.button, borderWidth: 2, borderColor: colors.line, paddingHorizontal: 16, paddingVertical: 14, marginBottom: 6 },
  modelAnswer: { backgroundColor: colors.card, borderRadius: radius.card, borderWidth: 2, padding: 16 },
  modelLabel: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.muted },
  modelText: { fontFamily: fonts.body, fontSize: 18, lineHeight: 25, color: colors.ink, marginTop: 4 },
  selfGrade: { flexDirection: "row", gap: 10, marginTop: 6 },
  feedback: { borderRadius: radius.card, padding: 18, marginTop: 18 },
  verdict: { fontFamily: fonts.display, fontSize: 24 },
  expected: { fontFamily: fonts.bodyBold, fontSize: 17, color: colors.ink, marginTop: 4 },
  explanation: { fontFamily: fonts.body, fontSize: 17, lineHeight: 24, color: colors.ink, marginTop: 6 },
  scoreCard: { borderRadius: radius.card, padding: 28, alignItems: "center", marginTop: 24 },
  scoreBig: { fontFamily: fonts.display, fontSize: 72, color: "#FFFFFF", letterSpacing: -2 },
  scoreMsg: { fontFamily: fonts.bodyBold, fontSize: 20, color: "#FFFFFF", marginTop: 4 },
  scoreXp: { fontFamily: fonts.display, fontSize: 22, color: "#FFFFFF", marginTop: 10, opacity: 0.95 },
  summaryNote: { fontFamily: fonts.body, fontSize: 15, color: colors.muted, textAlign: "center", marginTop: 14, lineHeight: 21 },
});
