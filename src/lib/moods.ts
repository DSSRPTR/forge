import type { ThemeId } from "../types";

export const MOOD_IDS = ["grit", "hope", "focus", "courage", "calm", "drive", "joy", "wisdom", "strength"] as const;
export type MoodId = (typeof MOOD_IDS)[number];

export const MOODS: { id: MoodId; label: string }[] = [
  { id: "grit", label: "Grit" },
  { id: "hope", label: "Hope" },
  { id: "focus", label: "Focus" },
  { id: "courage", label: "Courage" },
  { id: "calm", label: "Calm" },
  { id: "drive", label: "Drive" },
  { id: "joy", label: "Joy" },
  { id: "wisdom", label: "Wisdom" },
  { id: "strength", label: "Strength" },
];

const PATTERNS: Record<MoodId, RegExp[]> = {
  grit: [/\bgrit\b/i, /\bdisciplin/i, /\btenac/i, /\bwillpower\b/i, /\bfortitude\b/i, /\bpersist/i],
  hope: [/\bhope/i, /\boptimis/i, /\bbelie/i, /\bfaith\b/i],
  focus: [/\bfocus/i, /\bpracti[cs]/i, /\bpurpose\b/i, /\bgoal/i, /\bmind/i, /\battent/i],
  courage: [/\bcourage/i, /\bbrave/i, /\bfear/i, /\bdare/i, /\bbold/i],
  calm: [/\bcalm/i, /\bpatien/i, /\bpeace/i, /\bquiet/i, /\bstill\b/i],
  drive: [/\bdetermin/i, /\bambiti/i, /\beffort/i, /\bstriv/i, /\bsuccess/i, /\bwork\b/i, /\bresol/i],
  joy: [/\bjoy/i, /\bhapp/i, /\bcheer/i, /\bgratitud/i, /\bgrateful/i],
  wisdom: [/\bwisdom\b/i, /\bknowledge\b/i, /\blearn/i, /\bexperienc/i, /\bunderstand/i],
  strength: [/\bstrength\b/i, /\bendur/i, /\bresilien/i, /\bstrong\b/i, /\bpersever/i, /\bovercom/i, /\bfail/i],
};

const TOPIC_MOOD: Record<ThemeId, MoodId> = {
  grit: "grit",
  resilience: "strength",
  determination: "drive",
  "growth-mindset": "focus",
  "positive-mindset": "hope",
};

export function moodsFor(text: string, topic: ThemeId): MoodId[] {
  const found = MOOD_IDS.filter((id) => PATTERNS[id].some((pattern) => pattern.test(text)));
  if (found.length) return found;
  return [TOPIC_MOOD[topic]];
}

export function isMood(value: string): value is MoodId {
  return (MOOD_IDS as readonly string[]).includes(value);
}
