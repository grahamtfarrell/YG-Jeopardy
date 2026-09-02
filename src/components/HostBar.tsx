import type { GameRound } from "../types";

type HostBarProps = {
  currentRound: GameRound;
  onFullscreen: () => void;
  onNextRound: () => void;
  onReset: () => void;
};

const TITLES: Record<GameRound, string> = {
  jeopardy: "Jeopardy!",
  doubleJeopardy: "Double Jeopardy!",
  finalJeopardy: "Final Jeopardy!",
};

export function HostBar({
  currentRound,
  onFullscreen,
  onNextRound,
  onReset,
}: HostBarProps) {
  const nextLabel =
    currentRound === "jeopardy"
      ? "Double Jeopardy"
      : currentRound === "doubleJeopardy"
        ? "Final Jeopardy"
        : null;

  return (
    <header className="host-bar">
      <h1 className="round-title">{TITLES[currentRound]}</h1>
      <div className="host-actions">
        <button className="host-btn" onClick={onFullscreen} type="button">
          Fullscreen
        </button>
        {nextLabel ? (
          <button className="host-btn" onClick={onNextRound} type="button">
            {nextLabel}
          </button>
        ) : null}
        <button
          className="host-btn danger"
          onClick={() => {
            if (window.confirm("Reset the entire game? Scores and board progress will be lost.")) {
              onReset();
            }
          }}
          type="button"
        >
          Reset
        </button>
      </div>
    </header>
  );
}
