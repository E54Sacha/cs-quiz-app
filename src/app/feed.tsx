import { Image } from "expo-image";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, { Easing, FadeInDown, FadeInUp, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Figure } from "@/components/Figure";
import { FloatingShapes } from "@/components/FloatingShapes";
import { GameButton } from "@/components/GameButton";
import { pretty } from "@/lib/bank";
import { useBank } from "@/lib/BankContext";
import { fetchWikiDay, interleave, lessonFacts, type FeedCard } from "@/lib/feed";
import { colors, fonts, radius, subjectColor } from "@/lib/theme";

/** A full-screen, swipe-up feed of facts: "Did you know?" cards from the lessons and Wikipedia cards with photos. */
export default function Feed() {
  const { height, width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { bank } = useBank();
  const lessons = useMemo(() => (bank ? lessonFacts(bank.questions) : []), [bank]);
  const [wiki, setWiki] = useState<FeedCard[]>([]);
  const [wikiFailed, setWikiFailed] = useState(false);
  const [active, setActive] = useState(0);
  const daysLoaded = useRef(0);
  const loading = useRef(false);

  const loadMoreWiki = useCallback(async () => {
    if (loading.current || daysLoaded.current > 30) return;
    loading.current = true;
    try {
      const cards = await fetchWikiDay(daysLoaded.current);
      daysLoaded.current += 1;
      setWiki((w) => [...w, ...cards.filter((c) => !w.some((x) => x.id === c.id))]);
    } catch {
      setWikiFailed(true); // offline: the lesson facts still work
    } finally {
      loading.current = false;
    }
  }, []);

  useEffect(() => {
    loadMoreWiki();
  }, [loadMoreWiki]);

  const items = useMemo(() => interleave(lessons, wiki), [lessons, wiki]);

  // FlatList needs this callback to never change, hence no dependencies.
  const onViewable = useCallback(({ viewableItems }: { viewableItems: { index?: number | null }[] }) => {
    const first = viewableItems[0];
    if (first?.index != null) setActive(first.index);
  }, []);

  // Fetch the next day of Wikipedia cards a few cards before running out.
  useEffect(() => {
    if (!wikiFailed && items.length - active < 6) loadMoreWiki();
  }, [active, items.length, wikiFailed, loadMoreWiki]);

  return (
    <View style={styles.screen}>
      {items.length === 0 ? (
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
          onViewableItemsChanged={onViewable}
          viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
          windowSize={3}
          initialNumToRender={2}
          renderItem={({ item, index }) => (
            <View style={{ height, width }}>
              {item.kind === "lesson" ? <LessonCard card={item} active={index === active} insets={insets} /> : <WikiCard card={item} active={index === active} insets={insets} />}
            </View>
          )}
        />
      )}

      <View style={[styles.topBar, { top: insets.top + 8 }]} pointerEvents="box-none">
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} accessibilityRole="button" accessibilityLabel="Close the feed" hitSlop={12} style={styles.close}>
          <Text style={styles.closeText}>✕</Text>
        </Pressable>
        <Text style={styles.brand}>Discover</Text>
      </View>
      {active === 0 && items.length > 1 && (
        <Animated.Text entering={FadeInUp.delay(800)} style={[styles.swipeHint, { bottom: insets.bottom + 18 }]}>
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

function WikiCard({ card, active, insets }: { card: Extract<FeedCard, { kind: "wiki" }>; active: boolean; insets: Insets }) {
  const reduce = useReducedMotion();
  const zoom = useSharedValue(1);
  useEffect(() => {
    // A slow zoom on the photo while you read ("Ken Burns" effect).
    zoom.value = active && !reduce ? withTiming(1.12, { duration: 9000, easing: Easing.out(Easing.quad) }) : 1;
  }, [active, reduce, zoom]);
  const imageStyle = useAnimatedStyle(() => ({ transform: [{ scale: zoom.value }] }));

  return (
    <View style={[styles.card, styles.wikiCard]}>
      <View style={styles.photoWrap}>
        {card.image ? (
          <Animated.View style={[StyleSheet.absoluteFill, imageStyle]}>
            <Image source={{ uri: card.image }} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} alt={card.title} />
          </Animated.View>
        ) : null}
        <View style={styles.photoShade} />
      </View>
      {active && (
        <View style={[styles.wikiBody, { paddingBottom: insets.bottom + 40 }]}>
          <Animated.Text entering={FadeInDown.duration(400)} style={styles.wikiLabel}>
            {card.label}
          </Animated.Text>
          <Animated.Text entering={FadeInDown.delay(100).duration(400)} style={styles.wikiTitle}>
            {card.title}
          </Animated.Text>
          <Animated.Text entering={FadeInDown.delay(200).duration(500)} style={styles.wikiText} numberOfLines={7}>
            {card.text}
          </Animated.Text>
          <Animated.View entering={FadeInDown.delay(320).duration(450)}>
            <GameButton label="Read on Wikipedia" onPress={() => WebBrowser.openBrowserAsync(card.url).catch(() => {})} color="#FFFFFF" edge="#B9B4D6" textColor={colors.ink} style={{ marginTop: 16 }} />
          </Animated.View>
          <Text style={styles.creditDark}>From Wikipedia, the free encyclopedia</Text>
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
  close: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(0,0,0,0.35)", alignItems: "center", justifyContent: "center" },
  closeText: { fontFamily: fonts.bodyBold, fontSize: 18, color: "#FFFFFF" },
  brand: { fontFamily: fonts.display, fontSize: 22, color: "#FFFFFF", textShadowColor: "rgba(0,0,0,0.35)", textShadowRadius: 6 },
  swipeHint: { position: "absolute", alignSelf: "center", fontFamily: fonts.bodyBold, fontSize: 14, color: "rgba(255,255,255,0.85)" },
  card: { flex: 1, paddingHorizontal: 22, justifyContent: "center", overflow: "hidden" },
  cardBody: { maxWidth: 640, width: "100%", alignSelf: "center" },
  kicker: { fontFamily: fonts.display, fontSize: 40, color: "#FFFFFF", letterSpacing: -1 },
  from: { fontFamily: fonts.bodyBold, fontSize: 15, color: "rgba(255,255,255,0.85)", marginTop: 2 },
  fact: { fontFamily: fonts.displayBold, fontSize: 25, lineHeight: 33, color: "#FFFFFF", marginTop: 18 },
  actions: { flexDirection: "row", gap: 10, marginTop: 24 },
  credit: { fontFamily: fonts.body, fontSize: 13, color: "rgba(255,255,255,0.75)", marginTop: 14 },
  wikiCard: { paddingHorizontal: 0, justifyContent: "flex-end", backgroundColor: colors.ink },
  photoWrap: { position: "absolute", left: 0, right: 0, top: 0, bottom: "38%", overflow: "hidden", backgroundColor: "#2A2350" },
  photoShade: { position: "absolute", left: 0, right: 0, bottom: 0, height: 120, backgroundColor: "rgba(27,21,55,0.55)" },
  wikiBody: { paddingHorizontal: 22, paddingTop: 20, backgroundColor: colors.ink, borderTopLeftRadius: radius.card + 6, borderTopRightRadius: radius.card + 6, maxWidth: 680, width: "100%", alignSelf: "center" },
  wikiLabel: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.xp },
  wikiTitle: { fontFamily: fonts.display, fontSize: 30, color: "#FFFFFF", letterSpacing: -0.5, marginTop: 4 },
  wikiText: { fontFamily: fonts.body, fontSize: 17, lineHeight: 24, color: "rgba(255,255,255,0.88)", marginTop: 10 },
  creditDark: { fontFamily: fonts.body, fontSize: 12, color: "rgba(255,255,255,0.55)", marginTop: 12 },
});
