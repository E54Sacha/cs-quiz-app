import { router } from "expo-router";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { GameButton } from "@/components/GameButton";
import { pretty, topicsOf } from "@/lib/bank";
import { useBank } from "@/lib/BankContext";
import { colors, fonts, radius, subjectColor } from "@/lib/theme";

export default function Home() {
  const { bank, reload } = useBank();
  const subjects = bank ? [...new Set(bank.questions.map((q) => q.subject))].sort() : [];

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.logo}>Recall</Text>
        <Text style={styles.tagline}>Pick a subject and see what you still remember.</Text>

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
          <View style={styles.grid}>
            {subjects.map((subject) => {
              const c = subjectColor(subject);
              const count = bank.questions.filter((q) => q.subject === subject).length;
              const topics = topicsOf(bank.questions, subject).length;
              return (
                <GameButton
                  key={subject}
                  label={pretty(subject)}
                  accessibilityLabel={`${pretty(subject)}: ${count} questions in ${topics} topics`}
                  color={c.main}
                  edge={c.edge}
                  onPress={() => router.push({ pathname: "/subject", params: { s: subject } })}
                  style={styles.tile}
                >
                  <Text style={styles.tileTitle}>{pretty(subject)}</Text>
                  <Text style={styles.tileMeta}>
                    {count} questions, {topics} {topics === 1 ? "topic" : "topics"}
                  </Text>
                </GameButton>
              );
            })}
          </View>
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
  tagline: { fontFamily: fonts.body, fontSize: 18, color: colors.muted, marginTop: 4, marginBottom: 24 },
  center: { alignItems: "center", gap: 12, paddingVertical: 48 },
  muted: { fontFamily: fonts.body, fontSize: 16, color: colors.muted, lineHeight: 22 },
  empty: { backgroundColor: colors.card, borderRadius: radius.card, padding: 20 },
  emptyTitle: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.ink, marginBottom: 6 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 14 },
  tile: { flexGrow: 1, flexBasis: 150 },
  tileTitle: { fontFamily: fonts.display, fontSize: 26, color: "#FFFFFF", letterSpacing: -0.5 },
  tileMeta: { fontFamily: fonts.bodyBold, fontSize: 14, color: "rgba(255,255,255,0.88)", marginTop: 18 },
  note: { marginTop: 20, textAlign: "center" },
});
