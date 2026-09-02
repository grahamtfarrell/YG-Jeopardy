import { useCallback, useEffect, useMemo, useState } from "react";
import gameData from "../data/game.json";
import type {
  DailyDoublePhase,
  FinalPhase,
  GameData,
  GameRound,
  Judgment,
  OpenClue,
  Team,
} from "../types";
import { cellKey, maxDailyDoubleWager, maxFinalWager } from "../types";

const STORAGE_KEY = "yg-jeopardy-state-v1";
const game = gameData as GameData;

const DEFAULT_TEAMS: Team[] = [
  { name: "Team 1", score: 0 },
  { name: "Team 2", score: 0 },
  { name: "Team 3", score: 0 },
  { name: "Team 4", score: 0 },
];

type PersistedState = {
  teams: Team[];
  usedCells: string[];
  currentRound: GameRound;
  finalPhase: FinalPhase;
  finalWagers: number[];
  finalJudgments: Judgment[];
  finalWagersLocked: boolean;
  session: ClueSession;
};

type ClueSession = {
  openClue: OpenClue | null;
  ddPhase: DailyDoublePhase | null;
  ddTeamIndex: number | null;
  ddWager: number | null;
  showAnswer: boolean;
  judgments: Judgment[];
};

const emptyJudgments = (): Judgment[] => [null, null, null, null];

const defaultSession = (): ClueSession => ({
  openClue: null,
  ddPhase: null,
  ddTeamIndex: null,
  ddWager: null,
  showAnswer: false,
  judgments: emptyJudgments(),
});

function loadPersisted(): PersistedState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedState;
    if (!parsed.teams || parsed.teams.length !== 4) return null;
    return {
      ...defaultPersisted(),
      ...parsed,
      session: parsed.session ?? defaultSession(),
    };
  } catch {
    return null;
  }
}

function defaultPersisted(): PersistedState {
  return {
    teams: DEFAULT_TEAMS.map((team) => ({ ...team })),
    usedCells: [],
    currentRound: "jeopardy",
    finalPhase: "category",
    finalWagers: [0, 0, 0, 0],
    finalJudgments: emptyJudgments(),
    finalWagersLocked: false,
    session: defaultSession(),
  };
}

function clueValue(session: ClueSession): number {
  if (session.openClue?.isDailyDouble) {
    return session.ddWager ?? 0;
  }
  return session.openClue?.value ?? 0;
}

export function useGameState() {
  const initial = useMemo(() => loadPersisted() ?? defaultPersisted(), []);
  const [persisted, setPersisted] = useState<PersistedState>(initial);
  const [session, setSession] = useState<ClueSession>(initial.session);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...persisted, session }));
  }, [persisted, session]);

  const usedSet = useMemo(() => new Set(persisted.usedCells), [persisted.usedCells]);

  const currentBoard = useMemo(() => {
    if (persisted.currentRound === "finalJeopardy") return null;
    return game[persisted.currentRound];
  }, [persisted.currentRound]);

  const isCellUsed = useCallback(
    (categoryIndex: number, clueIndex: number) => {
      if (persisted.currentRound === "finalJeopardy") return false;
      return usedSet.has(cellKey(persisted.currentRound, categoryIndex, clueIndex));
    },
    [persisted.currentRound, usedSet],
  );

  const markUsed = useCallback((clue: OpenClue) => {
    const key = cellKey(clue.round, clue.categoryIndex, clue.clueIndex);
    setPersisted((prev) =>
      prev.usedCells.includes(key)
        ? prev
        : { ...prev, usedCells: [...prev.usedCells, key] },
    );
  }, []);

  const applyDelta = useCallback((teamIndex: number, delta: number) => {
    setPersisted((prev) => ({
      ...prev,
      teams: prev.teams.map((team, index) =>
        index === teamIndex ? { ...team, score: team.score + delta } : team,
      ),
    }));
  }, []);

  const openCell = useCallback(
    (categoryIndex: number, clueIndex: number) => {
      if (persisted.currentRound === "finalJeopardy") return;
      const round = persisted.currentRound;
      if (usedSet.has(cellKey(round, categoryIndex, clueIndex))) return;
      const category = game[round].categories[categoryIndex];
      const clue = category?.clues[clueIndex];
      if (!clue) return;

      const openClue: OpenClue = {
        round,
        categoryIndex,
        clueIndex,
        categoryName: category.name,
        value: clue.value,
        question: clue.question,
        answer: clue.answer,
        isDailyDouble: Boolean(clue.dailyDouble),
      };

      setSession({
        openClue,
        ddPhase: openClue.isDailyDouble ? "splash" : null,
        ddTeamIndex: null,
        ddWager: null,
        showAnswer: false,
        judgments: emptyJudgments(),
      });
    },
    [persisted.currentRound, usedSet],
  );

  const closeToBoard = useCallback(
    (markCellUsed: boolean) => {
      if (markCellUsed && session.openClue) {
        markUsed(session.openClue);
      }
      setSession(defaultSession());
    },
    [markUsed, session.openClue],
  );

  const toggleWrong = useCallback(
    (teamIndex: number) => {
      if (!session.openClue) return;
      if (session.openClue.isDailyDouble && session.ddTeamIndex !== teamIndex) return;
      if (session.judgments[teamIndex] === "correct") return;

      const value = clueValue(session);
      const next = [...session.judgments];
      if (next[teamIndex] === "wrong") {
        next[teamIndex] = null;
        applyDelta(teamIndex, value);
      } else {
        next[teamIndex] = "wrong";
        applyDelta(teamIndex, -value);
      }
      setSession({ ...session, judgments: next });
    },
    [applyDelta, session],
  );

  const markCorrect = useCallback(
    (teamIndex: number) => {
      if (!session.openClue) return;
      if (session.openClue.isDailyDouble && session.ddTeamIndex !== teamIndex) return;
      if (session.judgments[teamIndex] === "correct") return;

      const value = clueValue(session);
      if (session.judgments[teamIndex] === "wrong") {
        applyDelta(teamIndex, value);
      }
      applyDelta(teamIndex, value);
      markUsed(session.openClue);
      setSession(defaultSession());
    },
    [applyDelta, markUsed, session],
  );

  const nobody = useCallback(() => {
    closeToBoard(true);
  }, [closeToBoard]);

  const cancelOpenClue = useCallback(() => {
    const value = clueValue(session);
    session.judgments.forEach((judgment, index) => {
      if (judgment === "wrong") applyDelta(index, value);
    });
    setSession(defaultSession());
  }, [applyDelta, session]);

  const backDailyDouble = useCallback(() => {
    if (session.ddPhase === "wager") {
      setSession({
        ...session,
        ddPhase: "team",
        ddTeamIndex: null,
        ddWager: null,
      });
      return;
    }
    cancelOpenClue();
  }, [cancelOpenClue, session]);

  const setShowAnswer = useCallback((show: boolean) => {
    setSession((prev) => ({ ...prev, showAnswer: show }));
  }, []);

  const advanceDdSplash = useCallback(() => {
    setSession((prev) =>
      prev.ddPhase === "splash" ? { ...prev, ddPhase: "team" } : prev,
    );
  }, []);

  const setDdTeam = useCallback((teamIndex: number) => {
    setSession((prev) => ({
      ...prev,
      ddTeamIndex: teamIndex,
      ddPhase: "wager",
      ddWager: null,
    }));
  }, []);

  const confirmDdWager = useCallback((wager: number) => {
    setSession((prev) => {
      if (prev.ddTeamIndex === null) return prev;
      const max = maxDailyDoubleWager(
        persisted.teams[prev.ddTeamIndex].score,
        prev.openClue?.round ?? "jeopardy",
      );
      const nextWager = Math.min(Math.max(Math.round(wager), 5), max);
      return { ...prev, ddWager: nextWager, ddPhase: "clue" };
    });
  }, [persisted.teams]);

  const renameTeam = useCallback((teamIndex: number, name: string) => {
    const trimmed = name.trim() || DEFAULT_TEAMS[teamIndex].name;
    setPersisted((prev) => ({
      ...prev,
      teams: prev.teams.map((team, index) =>
        index === teamIndex ? { ...team, name: trimmed } : team,
      ),
    }));
  }, []);

  const goToRound = useCallback((round: GameRound) => {
    setSession(defaultSession());
    setPersisted((prev) => ({
      ...prev,
      currentRound: round,
      ...(round === "finalJeopardy"
        ? {
            finalPhase: "category" as const,
            finalWagers: [0, 0, 0, 0],
            finalJudgments: emptyJudgments(),
            finalWagersLocked: false,
          }
        : {}),
    }));
  }, []);

  const setFinalPhase = useCallback((phase: FinalPhase) => {
    setPersisted((prev) => ({ ...prev, finalPhase: phase }));
  }, []);

  const setFinalWager = useCallback((teamIndex: number, wager: number) => {
    setPersisted((prev) => {
      if (prev.finalWagersLocked) return prev;
      const max = maxFinalWager(prev.teams[teamIndex].score);
      const next = Math.min(Math.max(Math.round(wager) || 0, 0), max);
      const wagers = [...prev.finalWagers];
      wagers[teamIndex] = next;
      return { ...prev, finalWagers: wagers };
    });
  }, []);

  const lockFinalWagers = useCallback(() => {
    setPersisted((prev) => ({
      ...prev,
      finalWagersLocked: true,
      finalPhase: "clue",
    }));
    setSession((prev) => ({ ...prev, showAnswer: false }));
  }, []);

  const toggleFinalJudgment = useCallback((teamIndex: number, next: Exclude<Judgment, null>) => {
    setPersisted((prev) => {
      const current = prev.finalJudgments[teamIndex];
      const wager = prev.finalWagers[teamIndex] ?? 0;
      const judgments = [...prev.finalJudgments];
      let delta = 0;

      if (current === next) {
        judgments[teamIndex] = null;
        delta = next === "correct" ? -wager : wager;
      } else {
        if (current === "correct") delta -= wager;
        if (current === "wrong") delta += wager;
        judgments[teamIndex] = next;
        delta += next === "correct" ? wager : -wager;
      }

      return {
        ...prev,
        finalJudgments: judgments,
        teams: prev.teams.map((team, index) =>
          index === teamIndex ? { ...team, score: team.score + delta } : team,
        ),
      };
    });
  }, []);

  const resetGame = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setPersisted(defaultPersisted());
    setSession(defaultSession());
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void document.documentElement.requestFullscreen();
    }
  }, []);

  const ddMaxWager =
    session.ddTeamIndex === null || !session.openClue
      ? 0
      : maxDailyDoubleWager(
          persisted.teams[session.ddTeamIndex].score,
          session.openClue.round,
        );

  return {
    game,
    teams: persisted.teams,
    currentRound: persisted.currentRound,
    currentBoard,
    openClue: session.openClue,
    ddPhase: session.ddPhase,
    ddTeamIndex: session.ddTeamIndex,
    ddWager: session.ddWager,
    ddMaxWager,
    showAnswer: session.showAnswer,
    judgments: session.judgments,
    finalPhase: persisted.finalPhase,
    finalWagers: persisted.finalWagers,
    finalJudgments: persisted.finalJudgments,
    finalWagersLocked: persisted.finalWagersLocked,
    isCellUsed,
    openCell,
    toggleWrong,
    markCorrect,
    nobody,
    cancelOpenClue,
    backDailyDouble,
    setShowAnswer,
    advanceDdSplash,
    setDdTeam,
    confirmDdWager,
    renameTeam,
    goToRound,
    setFinalPhase,
    setFinalWager,
    lockFinalWagers,
    toggleFinalJudgment,
    resetGame,
    toggleFullscreen,
  };
}
