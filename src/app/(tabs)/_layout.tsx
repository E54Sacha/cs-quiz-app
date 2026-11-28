import { Tabs } from "expo-router/tabs";

import { TabIcon, type TabIconName } from "@/components/TabIcon";
import { colors, fonts } from "@/lib/theme";

const icon = (name: TabIconName) =>
  function Icon({ color }: { color: unknown }) {
    return <TabIcon name={name} color={typeof color === "string" ? color : colors.ink} />;
  };

/** The four main places of the app; a quiz opens on top of them (without the tab bar). */
export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: "#9C97B8",
        tabBarLabelStyle: { fontFamily: fonts.bodyBold, fontSize: 12 },
        // No fixed height: the tab bar adds the iPhone home-bar space by itself.
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.line, borderTopWidth: 2 },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Today", tabBarIcon: icon("today") }} />
      <Tabs.Screen name="subjects" options={{ title: "Subjects", tabBarIcon: icon("subjects") }} />
      <Tabs.Screen name="discover" options={{ title: "Discover", tabBarIcon: icon("discover") }} />
      <Tabs.Screen name="progress" options={{ title: "Progress", tabBarIcon: icon("progress") }} />
    </Tabs>
  );
}
