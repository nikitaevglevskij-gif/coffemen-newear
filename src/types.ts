export interface Prediction {
  id: string;
  text: string;
  collection: string;
  theme: "adventure" | "warmth" | "joy" | "possibility";
  rarity: "classic" | "special";
}

export interface SavedPrediction {
  id: string;
  text: string;
  collection: string;
  day: string;
  receivedAt: string;
}
