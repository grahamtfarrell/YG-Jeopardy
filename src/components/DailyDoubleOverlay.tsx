import { useState } from "react";
import { formatMoney } from "../types";
import type { OpenClue, Team } from "../types";

type DailyDoubleOverlayProps = {
  clue: OpenClue;
  teams: Team[];
  phase: "splash" | "team" | "wager";
  teamIndex: number | null;
  maxWager: number;
  onContinueSplash: () => void;
  onPickTeam: (teamIndex: number) => void;
  onConfirmWager: (wager: number) => void;
  onCancel: () => void;
};

export function DailyDoubleOverlay({
  clue,
  teams,
  phase,
  teamIndex,
  maxWager,
  onContinueSplash,
  onPickTeam,
  onConfirmWager,
  onCancel,
}: DailyDoubleOverlayProps) {
  const [wagerText, setWagerText] = useState("");
  const wager = Number(wagerText);
  const valid = Number.isFinite(wager) && wager >= 5 && wager <= maxWager;
  const selectedTeam = teamIndex !== null ? teams[teamIndex] : null;

  if (phase === "splash") {
    return (
      <div
        className="overlay dd-splash"
        onClick={onContinueSplash}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") onContinueSplash();
        }}
        role="button"
        tabIndex={0}
      >
        <div>
          <h2 className="dd-title">Daily Double</h2>
          <p className="dd-sub">Click to continue</p>
        </div>
      </div>
    );
  }

  if (phase === "team") {
    return (
      <div className="overlay" role="dialog" aria-label="Choose Daily Double team">
        <div className="overlay-top">
          <div className="overlay-meta">
            {clue.categoryName} · Daily Double
          </div>
          <button className="host-btn" onClick={onCancel} type="button">
            Back
          </button>
        </div>
        <div className="overlay-body">
          <div className="pick-team-panel">
            <p>Which team called this clue?</p>
            <div className="team-pick-grid">
              {teams.map((team, index) => (
                <button
                  className="team-pick"
                  key={team.name}
                  onClick={() => onPickTeam(index)}
                  type="button"
                >
                  {team.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="overlay" role="dialog" aria-label="Daily Double wager">
      <div className="overlay-top">
        <div className="overlay-meta">
          {selectedTeam?.name} · Daily Double
        </div>
        <button className="host-btn" onClick={onCancel} type="button">
          Back
        </button>
      </div>
      <div className="overlay-body">
        <form
          className="wager-panel"
          onSubmit={(event) => {
            event.preventDefault();
            if (valid) onConfirmWager(wager);
          }}
        >
          <label htmlFor="dd-wager">Enter wager</label>
          <input
            autoFocus
            className="wager-input"
            id="dd-wager"
            inputMode="numeric"
            min={5}
            max={maxWager}
            onChange={(event) => setWagerText(event.target.value)}
            type="number"
            value={wagerText}
          />
          <p className="max-hint">Max {formatMoney(maxWager)} · Min $5</p>
          <button className="host-btn" disabled={!valid} type="submit">
            Show clue
          </button>
        </form>
      </div>
    </div>
  );
}
