export const STYLE_IDS = ["ember", "molten", "cold-steel"] as const;
export type StyleId = (typeof STYLE_IDS)[number];

export const STYLES: { id: StyleId; label: string; detail: string }[] = [
  { id: "ember", label: "Ember", detail: "Charcoal plate, orange heat" },
  { id: "molten", label: "Molten", detail: "Red core, white-hot type" },
  { id: "cold-steel", label: "Cold Steel", detail: "Quenched plate, pale sparks" },
];

export const SIZES = [
  { id: "square", label: "Square", width: 1080, height: 1080 },
  { id: "portrait", label: "Portrait", width: 1080, height: 1350 },
  { id: "story", label: "Story", width: 1080, height: 1920 },
  { id: "landscape", label: "Landscape", width: 1200, height: 675 },
  { id: "wide", label: "Wide", width: 1920, height: 1080 },
] as const;

export type SizeId = (typeof SIZES)[number]["id"];

export function isStyle(value: string | null): value is StyleId {
  return value === "ember" || value === "molten" || value === "cold-steel";
}

export function isSize(value: string | null): value is SizeId {
  return SIZES.some((size) => size.id === value);
}
