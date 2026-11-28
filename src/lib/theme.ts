// Recall's look: a bright game palette, one colour per subject, chunky "pressable" cards.

export const colors = {
  bg: "#F3F1FF", // pale lavender: lets the subject colours pop
  card: "#FFFFFF",
  ink: "#1B1537",
  muted: "#5F5A7A",
  line: "#DCD8F0",
  right: "#14A86B",
  rightSoft: "#D6F5E8",
  wrong: "#E8384F",
  wrongSoft: "#FDE0E4",
  xp: "#F2A900",
};

/** Each subject gets its own colour (and a darker shade for the 3D edge of its buttons). */
const SUBJECT_COLORS: Record<string, { main: string; edge: string; soft: string }> = {
  cs: { main: "#5A4BF5", edge: "#3A2DC4", soft: "#E4E1FF" },
  maths: { main: "#FF7A2F", edge: "#C9561A", soft: "#FFE6D6" },
  physics: { main: "#0FA9A0", edge: "#0A7A73", soft: "#D3F3F0" },
  chemistry: { main: "#E2439A", edge: "#A82D70", soft: "#FCDDEE" },
  finance: { main: "#2E8B3E", edge: "#1F632B", soft: "#DDF1E0" },
  "general-knowledge": { main: "#C98B00", edge: "#946600", soft: "#FCEFCB" },
};
const FALLBACK = { main: "#6B6790", edge: "#4A4766", soft: "#E8E6F3" };

export const subjectColor = (subject: string) => SUBJECT_COLORS[subject] ?? FALLBACK;

/** A colour for each general-knowledge theme of the Discover feed, so those cards look like the lesson ones. */
const THEME_COLORS: Record<string, { main: string; edge: string; soft: string }> = {
  Space: { main: "#3B2F8F", edge: "#251C63", soft: "#E1DDF7" },
  Animals: { main: "#D9822B", edge: "#A25E18", soft: "#FBE8D3" },
  "Ocean life": { main: "#1C7FB8", edge: "#125A84", soft: "#D6ECF8" },
  "Human body": { main: "#D6455D", edge: "#A02F43", soft: "#FADDE2" },
  "Earth and weather": { main: "#2F9A6B", edge: "#1F6F4C", soft: "#D8F1E5" },
  "Science around you": { main: "#6A4BD8", edge: "#4A31A6", soft: "#E6E0FA" },
  Scientists: { main: "#8A5A2B", edge: "#62401E", soft: "#F1E4D6" },
  Inventions: { main: "#C2570F", edge: "#8F3F0A", soft: "#F9E2D3" },
  Technology: { main: "#2B6CB0", edge: "#1D4C80", soft: "#DCE9F7" },
  Food: { main: "#B5476B", edge: "#85324E", soft: "#F6DEE6" },
  Plants: { main: "#3F8F2F", edge: "#2C6620", soft: "#DDF0D8" },
  Places: { main: "#0F8C8C", edge: "#0A6464", soft: "#D2F0F0" },
  Sport: { main: "#E0533D", edge: "#A93B2A", soft: "#FBDDD8" },
  Music: { main: "#9B3FB5", edge: "#712C85", soft: "#F1DDF6" },
  "Art and games": { main: "#C9822B", edge: "#94601E", soft: "#F8E8D3" },
};

export const themeColor = (theme: string) => THEME_COLORS[theme] ?? FALLBACK;

export const fonts = {
  display: "BricolageGrotesque_800ExtraBold",
  displayBold: "BricolageGrotesque_700Bold",
  body: "Nunito_600SemiBold",
  bodyBold: "Nunito_800ExtraBold",
};

export const radius = { card: 22, button: 18 };
