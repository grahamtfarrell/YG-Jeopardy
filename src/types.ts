export type Clue = {
  value: number;
  question: string;
  answer: string;
  dailyDouble?: boolean;
};

export type Category = {
  name: string;
  clues: Clue[];
};

export type RoundBoard = {
  categories: Category[];
};

export type FinalJeopardyData = {
  category: string;
  question: string;
  answer: string;
};

export type GameData = {
  jeopardy: RoundBoard;
  doubleJeopardy: RoundBoard;
  finalJeopardy: FinalJeopardyData;
};

export type RoundKey = "jeopardy" | "doubleJeopardy";

export type GameRound = RoundKey | "finalJeopardy";

export type Team = {
  name: string;
  score: number;
};

export type Judgment = "correct" | "wrong" | null;

export type OpenClue = {
  round: RoundKey;
  categoryIndex: number;
  clueIndex: number;
  categoryName: string;
  value: number;
  question: string;
  answer: string;
  isDailyDouble: boolean;
};

export type DailyDoublePhase = "splash" | "team" | "wager" | "clue";

export type FinalPhase = "category" | "wagers" | "clue";

export function cellKey(round: RoundKey, categoryIndex: number, clueIndex: number): string {
  return `${round}:${categoryIndex}:${clueIndex}`;
}

export function roundMaxValue(round: RoundKey): number {
  return round === "jeopardy" ? 1000 : 2000;
}

export function maxDailyDoubleWager(score: number, round: RoundKey): number {
  return Math.max(score, roundMaxValue(round));
}

export function maxFinalWager(score: number): number {
  return Math.max(0, score);
}

export function formatMoney(amount: number): string {
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString("en-US");
  if (amount < 0) return `-$${formatted}`;
  return `$${formatted}`;
}
