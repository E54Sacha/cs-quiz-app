import { Image } from "expo-image";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from "react-native";
import Animated, { Easing, FadeInDown, FadeInUp, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Figure } from "@/components/Figure";
import { FloatingShapes } from "@/components/FloatingShapes";
import { GameButton } from "@/components/GameButton";
import { pretty } from "@/lib/bank";
import { useBank } from "@/lib/BankContext";
import { fetchTopicCards, interleave, lessonFacts, topicQueue, type FeedCard } from "@/lib/feed";
import { colors, fonts, radius, subjectColor, themeColor } from "@/lib/theme";

/** A full-screen, swipe-up feed of facts: "Did you know?" cards from the lessons and Wikipedia cards with photos. */
export default function Discover() {
  const safe = useSafeAreaInsets();
  // Each card fills the space between the top of the screen and the tab bar, measured once laid out.
  const [size, setSize] = useState({ width: 0, height: 0 });
  const { width, height } = size;
  const insets = { top: safe.top, bottom: 0 };
  const { bank } = useBank();
  const lessons = useMemo(() => (bank ? lessonFacts(bank.questions) : []), [bank]);
  const [wiki, setWiki] = useState<FeedCard[]>([]);
  const [wikiFailed, setWikiFailed] = useState(false);
  const [active, setActive] = useState(0);
  // The general-knowledge topics in a new random order each time; fetched a few at a time as you scroll.
  const queue = useRef(topicQueue());
  const loading = useRef(false);

  const loadMoreWiki = useCallback(async () => {
    if (loading.current || queue.current.length === 0) return;
    loading.current = true;
    const next = queue.current.splice(0, 5);
    try {
      const cards = await fetchTopicCards(next);
      if (cards.length === 0) setWikiFailed(true); // offline: the lesson facts still work
      setWiki((w) => [...w, ...cards.filter((c) => !w.some((x) => x.id === c.id))]);
    } finally {
      loading.current = false;
    }
  }, []);

  useEffect(() => {
    loadMoreWiki();
  }, [loadMoreWiki]);

  const items = useMemo(() => interleave(lessons, wiki), [lessons, wiki]);

  // FlatList refuses a viewability callback that changes after the first render. A lazy useState creates the
  // pair exactly once (useCallback can be recreated, e.g. by a code reload during development).
  const [viewabilityPairs] = useState(() => [
    {
      viewabilityConfig: { itemVisiblePercentThreshold: 60 },
      onViewableItemsChanged: ({ viewableItems }: { viewableItems: { index?: number | null }[] }) => {
        const first = viewableItems[0];
        if (first?.index != null) setActive(first.index);
      },
    },
  ]);

  // Fetch the next day of Wikipedia cards a few cards before running out.
  useEffect(() => {
    if (!wikiFailed && items.length - active < 6) loadMoreWiki();
  }, [active, items.length, wikiFailed, loadMoreWiki]);

  return (
    <View style={styles.screen} onLayout={(e) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
      {items.length === 0 || height === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator color="#FFFFFF" />
          <Text style={styles.loading}>Finding facts…</Text>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          pagingEnabled
          snapToInterval={height}
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          getItemLayout={(_, index) => ({ length: height, offset: height * index, index })}
          viewabilityConfigCallbackPairs={viewabilityPairs}
          windowSize={3}
          initialNumToRender={2}
          renderItem={({ item, index }) => (
            <View style={{ height, width }}>
              {item.kind === "lesson" ? <LessonCard card={item} active={index === active} insets={insets} /> : <WikiCard card={item} active={index === active} insets={insets} />}
            </View>
          )}
        />
      )}

      <View style={[styles.topBar, { top: insets.top + 10 }]} pointerEvents="none">
        <Text style={styles.brand}>Discover</Text>
      </View>
      {active === 0 && items.length > 1 && (
        <Animated.Text entering={FadeInUp.delay(800)} style={[styles.swipeHint, { bottom: 14 }]}>
          Swipe up for the next fact
        </Animated.Text>
      )}
    </View>
  );
}

type Insets = { top: number; bottom: number };

function LessonCard({ card, active, insets }: { card: Extract<FeedCard, { kind: "lesson" }>; active: boolean; insets: Insets }) {
  const c = subjectColor(card.subject);
  return (
    <View style={[styles.card, { backgroundColor: c.main, paddingTop: insets.top + 70, paddingBottom: insets.bottom + 40 }]}>
      {active && <FloatingShapes subject={card.subject} color="#FFFFFF" />}
      {/* Re-mounted when the card becomes active, so its content animates in every time you land on it. */}
      {active && (
        <View style={styles.cardBody}>
          <Animated.Text entering={FadeInDown.duration(400)} style={styles.kicker}>
            Did you know?
          </Animated.Text>
          <Animated.Text entering={FadeInDown.delay(80).duration(400)} style={styles.from}>
            {`${pretty(card.subject)}: ${pretty(card.topic)}`}
          </Animated.Text>
          <Animated.Text entering={FadeInDown.delay(180).duration(500)} style={styles.fact}>
            {card.fact}
          </Animated.Text>
          {card.figure && (
            <Animated.View entering={FadeInDown.delay(300).duration(500)}>
              <Figure svg={card.figure} />
            </Animated.View>
          )}
          <Animated.View entering={FadeInDown.delay(420).duration(450)} style={styles.actions}>
            <GameButton label="Quiz me on this" onPress={() => router.push({ pathname: "/play", params: { subject: card.subject, topic: card.topic } })} color="#FFFFFF" edge={c.edge} textColor={c.edge} style={{ flex: 1 }} />
            {card.source && (
              <GameButton label="Read the lesson" onPress={() => WebBrowser.openBrowserAsync(card.source!).catch(() => {})} color={c.edge} edge="rgba(0,0,0,0.35)" textColor="#FFFFFF" style={{ flex: 1 }} />
            )}
          </Animated.View>
          <Text style={styles.credit}>From your lesson: {card.title}</Text>
        </View>
      )}
    </View>
  );
}

/**
 * A general-knowledge card, built like the lesson cards (same colours per theme, fonts and buttons)
 * so the feed feels like one thing; the photo sits inside the card.
 */
function WikiCard({ card, active, insets }: { card: Extract<FeedCard, { kind: "wiki" }>; active: boolean; insets: Insets }) {
  const c = themeColor(card.label);
  const reduce = useReducedMotion();
  const zoom = useSharedValue(1);
  useEffect(() => {
    // A slow zoom on the photo while you read ("Ken Burns" effect).
    zoom.value = active && !reduce ? withTiming(1.12, { duration: 9000, easing: Easing.out(Easing.quad) }) : 1;
  }, [active, reduce, zoom]);
  const imageStyle = useAnimatedStyle(() => ({ transform: [{ scale: zoom.value }] }));

  return (
    <View style={[styles.card, { backgroundColor: c.main, paddingTop: insets.top + 70, paddingBottom: insets.bottom + 40 }]}>
      {active && <FloatingShapes subject={card.label} color="#FFFFFF" />}
      {active && (
        <View style={styles.cardBody}>
          <Animated.Text entering={FadeInDown.duration(400)} style={styles.kicker}>
            Did you know?
          </Animated.Text>
          <Animated.Text entering={FadeInDown.delay(80).duration(400)} style={styles.from}>
            {`${card.label}: ${card.title}`}
          </Animated.Text>
          {card.image && (
            <Animated.View entering={FadeInDown.delay(160).duration(450)} style={styles.photo}>
              <Animated.View style={[StyleSheet.absoluteFill, imageStyle]}>
                <Image source={{ uri: card.image }} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} alt={card.title} />
              </Animated.View>
            </Animated.View>
          )}
          <Animated.Text entering={FadeInDown.delay(260).duration(500)} style={styles.factSmall}>
            {card.text}
          </Animated.Text>
          <Animated.View entering={FadeInDown.delay(380).duration(450)} style={styles.actions}>
            <GameButton label="Quiz me on this" onPress={() => router.push({ pathname: "/play", params: { mode: "gk", theme: card.label } })} color="#FFFFFF" edge={c.edge} textColor={c.edge} style={{ flex: 1 }} />
            <GameButton label="Read more" onPress={() => WebBrowser.openBrowserAsync(card.url).catch(() => {})} color={c.edge} edge="rgba(0,0,0,0.35)" textColor="#FFFFFF" style={{ flex: 1 }} />
          </Animated.View>
          <Text style={styles.credit}>From Simple English Wikipedia</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ink },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  loading: { fontFamily: fonts.bodyBold, fontSize: 16, color: "#FFFFFF" },
  topBar: { position: "absolute", left: 16, right: 16, flexDirection: "row", alignItems: "center", gap: 12 },
  brand: { fontFamily: fonts.display, fontSize: 22, color: "#FFFFFF", textShadowColor: "rgba(0,0,0,0.35)", textShadowRadius: 6 },
  swipeHint: { position: "absolute", alignSelf: "center", fontFamily: fonts.bodyBold, fontSize: 14, color: "rgba(255,255,255,0.85)" },
  card: { flex: 1, paddingHorizontal: 22, justifyContent: "center", overflow: "hidden" },
  cardBody: { maxWidth: 640, width: "100%", alignSelf: "center" },
  kicker: { fontFamily: fonts.display, fontSize: 40, color: "#FFFFFF", letterSpacing: -1 },
  from: { fontFamily: fonts.bodyBold, fontSize: 15, color: "rgba(255,255,255,0.85)", marginTop: 2 },
  fact: { fontFamily: fonts.displayBold, fontSize: 25, lineHeight: 33, color: "#FFFFFF", marginTop: 18 },
  actions: { flexDirection: "row", gap: 10, marginTop: 24 },
  // General-knowledge cards: a rounded photo, and the explanation a little smaller than a lesson fact (it's longer).
  photo: { height: 160, borderRadius: radius.card, overflow: "hidden", marginTop: 16, backgroundColor: "rgba(0,0,0,0.15)" },
  factSmall: { fontFamily: fonts.displayBold, fontSize: 20, lineHeight: 27, color: "#FFFFFF", marginTop: 16 },
  credit: { fontFamily: fonts.body, fontSize: 13, color: "rgba(255,255,255,0.75)", marginTop: 14 },
});
