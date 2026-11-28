import Svg, { Path, Rect } from "react-native-svg";

export type TabIconName = "today" | "subjects" | "discover" | "progress";

/** Simple drawn icons for the tab bar (no icon font needed). */
export function TabIcon({ name, color, size = 26 }: { name: TabIconName; color: string; size?: number }) {
  const common = { stroke: color, strokeWidth: 2.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === "today" && (
        <>
          <Path d="M4 11.5 12 5l8 6.5" {...common} />
          <Path d="M6.5 10v9h11v-9" {...common} />
          <Path d="M10.5 19v-4.5h3V19" {...common} />
        </>
      )}
      {name === "subjects" && (
        <>
          <Rect x="4" y="4" width="7" height="7" rx="2" {...common} />
          <Rect x="13" y="4" width="7" height="7" rx="2" {...common} />
          <Rect x="4" y="13" width="7" height="7" rx="2" {...common} />
          <Rect x="13" y="13" width="7" height="7" rx="2" {...common} />
        </>
      )}
      {name === "discover" && (
        <>
          <Path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z" {...common} />
          <Path d="M18.5 16.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" {...common} strokeWidth={1.6} />
        </>
      )}
      {name === "progress" && (
        <>
          <Path d="M5 19.5V13" {...common} />
          <Path d="M10 19.5V8.5" {...common} />
          <Path d="M15 19.5v-8" {...common} />
          <Path d="M20 19.5V5" {...common} />
        </>
      )}
    </Svg>
  );
}
