export const BACKGROUND_MOODS = ["Fiery", "Epic", "Calm", "Night"] as const;
export type BackgroundMood = (typeof BACKGROUND_MOODS)[number];

export type LibraryBackground = {
  id: string;
  title: string;
  subject: string;
  mood: BackgroundMood;
  themes: string[];
  file: string;
};

export const LIBRARY: LibraryBackground[] = [
  {
    id: "forge-sparks",
    title: "Forge sparks",
    subject: "Shower of glowing sparks rising from a blacksmith forge",
    mood: "Fiery",
    themes: ["Work", "Growth"],
    file: "/backgrounds/forge-sparks.jpg",
  },
  {
    id: "molten-pour",
    title: "Molten steel pour",
    subject: "Ladle pouring a stream of molten steel in a foundry",
    mood: "Fiery",
    themes: ["Work", "Success"],
    file: "/backgrounds/molten-pour.jpg",
  },
  {
    id: "anvil-hammer",
    title: "Anvil and hammer",
    subject: "Iron anvil with a hammer, lit by ember light",
    mood: "Fiery",
    themes: ["Work", "Perseverance"],
    file: "/backgrounds/anvil-hammer.jpg",
  },
  {
    id: "ember-bokeh",
    title: "Ember bokeh",
    subject: "Soft out-of-focus glowing embers over dark steel",
    mood: "Fiery",
    themes: ["Dreams", "Mindset"],
    file: "/backgrounds/ember-bokeh.jpg",
  },
  {
    id: "summit-dawn",
    title: "Summit at dawn",
    subject: "Mountain summit at dawn above a sea of clouds",
    mood: "Epic",
    themes: ["Success", "Dreams"],
    file: "/backgrounds/summit-dawn.jpg",
  },
  {
    id: "lighthouse-storm",
    title: "Lighthouse in a storm",
    subject: "Lighthouse on a rocky coast in a stormy sea at night",
    mood: "Epic",
    themes: ["Courage", "Perseverance"],
    file: "/backgrounds/lighthouse-storm.jpg",
  },
  {
    id: "runner-sunrise",
    title: "Runner at sunrise",
    subject: "Silhouette of a runner on an empty track at sunrise",
    mood: "Epic",
    themes: ["Perseverance", "Growth"],
    file: "/backgrounds/runner-sunrise.jpg",
  },
  {
    id: "desert-road",
    title: "Desert road at dusk",
    subject: "Empty desert road at dusk with an orange horizon",
    mood: "Epic",
    themes: ["Perseverance", "Dreams"],
    file: "/backgrounds/desert-road.jpg",
  },
  {
    id: "misty-forest",
    title: "Misty forest path",
    subject: "Misty forest path in the early morning",
    mood: "Calm",
    themes: ["Growth", "Mindset"],
    file: "/backgrounds/misty-forest.jpg",
  },
  {
    id: "chess-strategy",
    title: "Chess king",
    subject: "Dark steel chess king rim-lit by ember light",
    mood: "Calm",
    themes: ["Mindset", "Success"],
    file: "/backgrounds/chess-strategy.jpg",
  },
  {
    id: "city-night",
    title: "City skyline at night",
    subject: "City skyline at night across dark water",
    mood: "Night",
    themes: ["Success", "Dreams"],
    file: "/backgrounds/city-night.jpg",
  },
  {
    id: "starfield",
    title: "Starfield",
    subject: "Starfield with a faint orange nebula glow",
    mood: "Night",
    themes: ["Dreams", "Mindset"],
    file: "/backgrounds/starfield.jpg",
  },
];

export function libraryById(id: string | null | undefined): LibraryBackground | undefined {
  return LIBRARY.find((item) => item.id === id);
}
