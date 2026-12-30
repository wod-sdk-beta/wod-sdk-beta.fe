/** Defines the emoji picker categories, in display order. */
export const EmojiCategory = {
  /** Refers to smileys, emotion and people. */
  SmileysPeople: 'smileysPeople',
  /** Refers to animals and nature. */
  AnimalsNature: 'animalsNature',
  /** Refers to food and drink. */
  FoodDrink: 'foodDrink',
  /** Refers to activities, sport and events. */
  Activity: 'activity',
  /** Refers to travel and places. */
  TravelPlaces: 'travelPlaces',
  /** Refers to objects. */
  Objects: 'objects',
  /** Refers to symbols. */
  Symbols: 'symbols',
  /** Refers to flags. */
  Flags: 'flags',
} as const;

export type EmojiCategory = (typeof EmojiCategory)[keyof typeof EmojiCategory];
