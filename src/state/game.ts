import { cellCount, roundMaxValue } from "../lib/content";
import type {
  ActiveClue,
  CellRef,
  FinalState,
  FinalStep,
  FxKind,
  GameContent,
  GameState,
  Judgment,
} from "../types";
import { cellKey } from "../types";

export const MIN_TEAMS = 2;
export const MAX_TEAMS = 6;
export const DEFAULT_TEAM_NAMES = ["Team 1", "Team 2", "Team 3", "Team 4", "Team 5", "Team 6"];

export type Action =
  | { type: "start" }
  | { type: "addTeam" }
  | { type: "removeTeam"; team: number }
  | { type: "renameTeam"; team: number; name: string }
  | { type: "adjustScore"; team: number; delta: number }
  | { type: "openCell"; cell: CellRef }
  | { type: "ddContinue" }
  | { type: "ddPickTeam"; team: number }
  | { type: "ddWager"; wager: number }
  | { type: "ddBack" }
  | { type: "correct"; team: number }
  | { type: "wrong"; team: number }
  | { type: "toggleReveal" }
  | { type: "closeClue" } // nobody got it: marks the clue played
  | { type: "cancelClue" } // opened by mistake: refunds and leaves the clue on the board
  | { type: "startTimer"; seconds: number }
  | { type: "stopTimer" }
  | { type: "toggleUsed"; cell: CellRef }
  | { type: "goRound"; round: number }
  | { type: "goFinal" }
  | { type: "finalStep"; step: FinalStep }
  | { type: "finalWager"; team: number; wager: number | null }
  | { type: "finalJudge"; team: number; judgment: Exclude<Judgment, null> }
  | { type: "finalToggleAnswer" }
  | { type: "finalTimer"; seconds: number }
  | { type: "finish" }
  | { type: "resume"; stage: "round" | "final" } // go back without losing anything
  | { type: "backToLobby" }
  | { type: "newGame" }
  | { type: "toggleMute" };

const blank = <T,>(n: number, v: T): T[] => Array.from({ length: n }, () => v);

function freshFinal(teams: number): FinalState {
  return {
    step: "category",
    wagers: blank<number | null>(teams, null),
    judgments: blank<Judgment>(teams, null),
    showAnswer: false,
    timerEndsAt: null,
  };
}

export function initialGame(): GameState {
  return {
    stage: "lobby",
    roundIndex: 0,
    teams: DEFAULT_TEAM_NAMES.slice(0, 4).map((name) => ({ name, score: 0 })),
    used: [],
    clue: null,
    final: freshFinal(4),
    fx: { kind: "none", id: 0 },
    muted: false,
  };
}

/** Repairs a saved state that came from an older version or a different team count. */
export function repairGame(raw: unknown): GameState {
  const base = initialGame();
  const s = raw as Partial<GameState> | null;
  if (!s || !Array.isArray(s.teams) || s.teams.length < MIN_TEAMS) return base;
  const n = s.teams.length;
  const final = { ...freshFinal(n), ...(s.final ?? {}) };
  if (final.wagers.length !== n) final.wagers = blank(n, null);
  if (final.judgments.length !== n) final.judgments = blank(n, null);
  return {
    ...base,
    ...s,
    teams: s.teams.map((t, i) => ({
      name: String(t?.name ?? DEFAULT_TEAM_NAMES[i]),
      score: Number(t?.score) || 0,
    })),
    used: Array.isArray(s.used) ? s.used : [],
    clue: s.clue && s.clue.judgments?.length === n ? s.clue : null,
    final,
    fx: { kind: "none", id: s.fx?.id ?? 0 },
  };
}

export function clueAt(content: GameContent, cell: CellRef) {
  return content.rounds[cell.r]?.categories[cell.c]?.clues[cell.q];
}

/** Money riding on the open clue (the wager on a Daily Double). */
export function liveValue(state: GameState, content: GameContent): number {
  const c = state.clue;
  if (!c) return 0;
  if (c.dd) return c.dd.wager ?? 0;
  return clueAt(content, c)?.value ?? 0;
}

export function ddMaxWager(state: GameState, content: GameContent, team: number): number {
  const r = state.clue?.r ?? state.roundIndex;
  return Math.max(state.teams[team]?.score ?? 0, roundMaxValue(content.rounds[r]));
}

export function finalMaxWager(score: number): number {
  return Math.max(0, score);
}

export function roundComplete(state: GameState, content: GameContent): boolean {
  const total = cellCount(content.rounds[state.roundIndex]);
  const prefix = `${state.roundIndex}:`;
  return total > 0 && state.used.filter((k) => k.startsWith(prefix)).length >= total;
}

const withFx = (s: GameState, kind: FxKind, extra: { team?: number; delta?: number } = {}): GameState => ({
  ...s,
  fx: { kind, id: s.fx.id + 1, ...extra },
});

const addScore = (s: GameState, team: number, delta: number): GameState => ({
  ...s,
  teams: s.teams.map((t, i) => (i === team ? { ...t, score: t.score + delta } : t)),
});

const markUsed = (s: GameState, cell: CellRef): GameState => {
  const key = cellKey(cell);
  return s.used.includes(key) ? s : { ...s, used: [...s.used, key] };
};

const setClue = (s: GameState, patch: Partial<ActiveClue>): GameState =>
  s.clue ? { ...s, clue: { ...s.clue, ...patch } } : s;

export function reduce(state: GameState, action: Action, content: GameContent): GameState {
  const s = state;
  const clue = s.clue;

  switch (action.type) {
    case "start": {
      const fresh: GameState = {
        ...s,
        stage: "round",
        roundIndex: 0,
        used: [],
        clue: null,
        teams: s.teams.map((t) => ({ ...t, score: 0 })),
        final: freshFinal(s.teams.length),
      };
      return withFx(fresh, "round");
    }

    case "addTeam": {
      if (s.teams.length >= MAX_TEAMS) return s;
      const n = s.teams.length + 1;
      const used = new Set(s.teams.map((t) => t.name));
      const name = DEFAULT_TEAM_NAMES.find((x) => !used.has(x)) ?? `Team ${n}`;
      return { ...s, teams: [...s.teams, { name, score: 0 }], clue: null, final: freshFinal(n) };
    }

    case "removeTeam": {
      if (s.teams.length <= MIN_TEAMS) return s;
      const teams = s.teams.filter((_, i) => i !== action.team);
      return { ...s, teams, clue: null, final: freshFinal(teams.length) };
    }

    case "renameTeam":
      return {
        ...s,
        teams: s.teams.map((t, i) =>
          i === action.team ? { ...t, name: action.name.trim() || DEFAULT_TEAM_NAMES[i] } : t,
        ),
      };

    case "adjustScore":
      return withFx(addScore(s, action.team, action.delta), "adjust", {
        team: action.team,
        delta: action.delta,
      });

    case "openCell": {
      if (s.stage !== "round" || clue) return s;
      if (s.used.includes(cellKey(action.cell))) return s;
      const q = clueAt(content, action.cell);
      if (!q) return s;
      const isDD = Boolean(q.dailyDouble);
      const next: GameState = {
        ...s,
        clue: {
          ...action.cell,
          dd: isDD ? { step: "splash", team: null, wager: null } : null,
          judgments: blank<Judgment>(s.teams.length, null),
          revealed: false,
          timerEndsAt: null,
        },
      };
      return withFx(next, isDD ? "dd" : "open");
    }

    case "ddContinue":
      if (!clue?.dd || clue.dd.step !== "splash") return s;
      return setClue(s, { dd: { ...clue.dd, step: "team" } });

    case "ddPickTeam":
      if (!clue?.dd) return s;
      return setClue(s, { dd: { step: "wager", team: action.team, wager: null } });

    case "ddWager": {
      if (!clue?.dd || clue.dd.team === null) return s;
      const max = ddMaxWager(s, content, clue.dd.team);
      const wager = Math.min(Math.max(Math.round(action.wager), 5), max);
      return withFx(setClue(s, { dd: { ...clue.dd, step: "live", wager } }), "open");
    }

    case "ddBack": {
      if (!clue?.dd) return s;
      if (clue.dd.step === "wager") return setClue(s, { dd: { step: "team", team: null, wager: null } });
      if (clue.dd.step === "live") return setClue(s, { dd: { ...clue.dd, step: "wager", wager: null } });
      return { ...s, clue: null };
    }

    case "correct": {
      if (!clue) return s;
      if (clue.dd && (clue.dd.step !== "live" || clue.dd.team !== action.team)) return s;
      const value = liveValue(s, content);
      let next = s;
      if (clue.judgments[action.team] === "wrong") next = addScore(next, action.team, value);
      next = addScore(next, action.team, value);
      next = markUsed({ ...next, clue: null }, clue);
      return withFx(next, "correct", { team: action.team, delta: value });
    }

    case "wrong": {
      if (!clue) return s;
      if (clue.dd && (clue.dd.step !== "live" || clue.dd.team !== action.team)) return s;
      const value = liveValue(s, content);
      if (clue.dd) {
        // A Daily Double has one shot: wrong ends it and shows the answer.
        const next = addScore(s, action.team, -value);
        const judgments = [...clue.judgments];
        judgments[action.team] = "wrong";
        return withFx(
          markUsed(setClue(next, { judgments, revealed: true, timerEndsAt: null }), clue),
          "wrong",
          { team: action.team, delta: -value },
        );
      }
      const judgments = [...clue.judgments];
      if (judgments[action.team] === "wrong") {
        judgments[action.team] = null;
        return setClue(addScore(s, action.team, value), { judgments });
      }
      judgments[action.team] = "wrong";
      const everyoneWrong = judgments.every((j) => j === "wrong");
      const next = setClue(addScore(s, action.team, -value), {
        judgments,
        timerEndsAt: null,
        revealed: clue.revealed || everyoneWrong,
      });
      return withFx(next, "wrong", { team: action.team, delta: -value });
    }

    case "toggleReveal":
      if (!clue) return s;
      return clue.revealed
        ? setClue(s, { revealed: false })
        : withFx(setClue(s, { revealed: true, timerEndsAt: null }), "reveal");

    case "closeClue":
      if (!clue) return s;
      return markUsed({ ...s, clue: null }, clue);

    case "cancelClue": {
      if (!clue) return s;
      // A finished Daily Double (judged wrong) is already settled; just close it.
      if (clue.dd && clue.judgments.some((j) => j)) return { ...s, clue: null };
      const value = liveValue(s, content);
      let next: GameState = { ...s, clue: null };
      clue.judgments.forEach((j, i) => {
        if (j === "wrong") next = addScore(next, i, value);
      });
      return next;
    }

    case "startTimer":
      if (!clue || action.seconds <= 0) return s;
      return withFx(setClue(s, { timerEndsAt: Date.now() + action.seconds * 1000 }), "timer");

    case "stopTimer":
      return setClue(s, { timerEndsAt: null });

    case "toggleUsed": {
      const key = cellKey(action.cell);
      return {
        ...s,
        used: s.used.includes(key) ? s.used.filter((k) => k !== key) : [...s.used, key],
      };
    }

    case "goRound":
      if (!content.rounds[action.round]) return s;
      return withFx({ ...s, stage: "round", roundIndex: action.round, clue: null }, "round");

    case "goFinal":
      if (!content.final) return reduce(s, { type: "finish" }, content);
      return withFx({ ...s, stage: "final", clue: null, final: freshFinal(s.teams.length) }, "final");

    case "finalStep": {
      // Teams at $0 or below can only wager $0, so fill that in for them.
      const wagers =
        action.step === "wagers"
          ? s.final.wagers.map((w, i) => w ?? (s.teams[i].score <= 0 ? 0 : null))
          : s.final.wagers;
      const next = { ...s, final: { ...s.final, wagers, step: action.step, timerEndsAt: null } };
      return action.step === "clue" ? withFx(next, "open") : next;
    }

    case "finalWager": {
      const wagers = [...s.final.wagers];
      wagers[action.team] =
        action.wager === null
          ? null
          : Math.min(Math.max(0, Math.round(action.wager)), finalMaxWager(s.teams[action.team].score));
      return { ...s, final: { ...s.final, wagers } };
    }

    case "finalJudge": {
      const wager = s.final.wagers[action.team] ?? 0;
      const current = s.final.judgments[action.team];
      const judgments = [...s.final.judgments];
      let delta = 0;
      if (current === "correct") delta -= wager;
      if (current === "wrong") delta += wager;
      if (current === action.judgment) {
        judgments[action.team] = null;
        return { ...addScore(s, action.team, delta), final: { ...s.final, judgments } };
      }
      judgments[action.team] = action.judgment;
      delta += action.judgment === "correct" ? wager : -wager;
      return withFx(
        { ...addScore(s, action.team, delta), final: { ...s.final, judgments, step: "judge" } },
        action.judgment,
        { team: action.team, delta: action.judgment === "correct" ? wager : -wager },
      );
    }

    case "finalToggleAnswer":
      return s.final.showAnswer
        ? { ...s, final: { ...s.final, showAnswer: false } }
        : withFx({ ...s, final: { ...s.final, showAnswer: true, timerEndsAt: null } }, "reveal");

    case "finalTimer":
      if (action.seconds <= 0) return { ...s, final: { ...s.final, timerEndsAt: null } };
      return withFx(
        { ...s, final: { ...s.final, timerEndsAt: Date.now() + action.seconds * 1000 } },
        "timer",
      );

    case "finish":
      return withFx({ ...s, stage: "winner", clue: null }, "win");

    case "resume":
      if (action.stage === "final" && !content.final) return { ...s, stage: "round" };
      return { ...s, stage: action.stage };

    case "backToLobby":
      return { ...s, stage: "lobby", clue: null };

    case "newGame":
      return {
        ...initialGame(),
        teams: s.teams.map((t) => ({ ...t, score: 0 })),
        final: freshFinal(s.teams.length),
        muted: s.muted,
        fx: { kind: "none", id: s.fx.id + 1 },
      };

    case "toggleMute":
      return { ...s, muted: !s.muted };
  }
}
