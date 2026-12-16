// ---------- Game content (what you edit) ----------

export type Clue = {
  value: number;
  clue: string;
  answer: string;
  dailyDouble?: boolean;
  /** Optional picture shown with the clue (a URL or a pasted data: image). */
  image?: string;
};

export type Category = {
  name: string;
  clues: Clue[];
};

export type Round = {
  name: string;
  categories: Category[];
};

export type FinalRound = {
  category: string;
  clue: string;
  answer: string;
  image?: string;
};

export type GameContent = {
  title: string;
  /** Seconds on the clue timer. 0 hides the timer. */
  timerSeconds: number;
  /** Seconds teams get to write their Final answer. 0 hides the timer. */
  finalTimerSeconds: number;
  rounds: Round[];
  final: FinalRound | null;
};

// ---------- Live game state (what happens during play) ----------

export type Judgment = "correct" | "wrong" | null;

export type Team = {
  name: string;
  score: number;
};

export type CellRef = { r: number; c: number; q: number };

export type DDStep = "splash" | "team" | "wager" | "live";

export type ActiveClue = CellRef & {
  dd: null | { step: DDStep; team: number | null; wager: number | null };
  judgments: Judgment[];
  revealed: boolean;
  timerEndsAt: number | null;
};

export type FinalStep = "category" | "wagers" | "clue" | "judge";

export type FinalState = {
  step: FinalStep;
  wagers: (number | null)[];
  judgments: Judgment[];
  showAnswer: boolean;
  timerEndsAt: number | null;
};

export type Stage = "lobby" | "round" | "final" | "winner";

export type FxKind =
  | "none"
  | "open"
  | "dd"
  | "correct"
  | "wrong"
  | "reveal"
  | "round"
  | "final"
  | "timer"
  | "adjust"
  | "win";

/** A one-shot effect (sound / animation). Each screen plays it once when `id` changes. */
export type Fx = { kind: FxKind; id: number; team?: number; delta?: number };

export type GameState = {
  stage: Stage;
  roundIndex: number;
  teams: Team[];
  used: string[];
  clue: ActiveClue | null;
  final: FinalState;
  fx: Fx;
  muted: boolean;
};

export const cellKey = ({ r, c, q }: CellRef) => `${r}:${c}:${q}`;
