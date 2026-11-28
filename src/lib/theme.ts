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

export const fonts = {
  display: "BricolageGrotesque_800ExtraBold",
  displayBold: "BricolageGrotesque_700Bold",
  body: "Nunito_600SemiBold",
  bodyBold: "Nunito_800ExtraBold",
};

export const radius = { card: 22, button: 18 };
