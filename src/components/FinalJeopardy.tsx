import { useState } from "react";
import { formatMoney, maxFinalWager } from "../types";
import type { FinalJeopardyData, FinalPhase, Judgment, Team } from "../types";

type FinalJeopardyProps = {
  data: FinalJeopardyData;
  teams: Team[];
  phase: FinalPhase;
  wagers: number[];
  judgments: Judgment[];
  locked: boolean;
  showAnswer: boolean;
  onPhase: (phase: FinalPhase) => void;
  onWager: (teamIndex: number, wager: number) => void;
  onLockWagers: () => void;
  onShowAnswer: (show: boolean) => void;
  onJudge: (teamIndex: number, judgment: Exclude<Judgment, null>) => void;
};

function WagerInput({
  autoFocus,
  disabled,
  onChange,
  value,
}: {
  autoFocus?: boolean;
  disabled: boolean;
  onChange: (value: number) => void;
  value: number;
}) {
  const [text, setText] = useState(value ? String(value) : "");

  return (
    <input
      autoFocus={autoFocus}
      className="wager-input masked"
      disabled={disabled}
      inputMode="numeric"
      onChange={(event) => {
        const next = event.target.value.replace(/[^\d]/g, "");
        setText(next);
        onChange(next === "" ? 0 : Number(next));
      }}
      onFocus={(event) => event.currentTarget.select()}
      placeholder="0"
      type="text"
      value={text}
    />
  );
}

export function FinalJeopardy({
  data,
  teams,
  phase,
  wagers,
  judgments,
  locked,
  showAnswer,
  onPhase,
  onWager,
  onLockWagers,
  onShowAnswer,
  onJudge,
}: FinalJeopardyProps) {
  const allJudged = judgments.every((judgment) => judgment !== null);

  return (
    <div className="overlay in-flow" role="dialog" aria-label="Final Jeopardy">
      <div className="overlay-top">
        <div className="overlay-meta">Final Jeopardy · {data.category}</div>
        <div className="overlay-controls">
          {phase === "category" ? (
            <button className="host-btn" onClick={() => onPhase("wagers")} type="button">
              Enter wagers
            </button>
          ) : null}
          {phase === "wagers" ? (
            <>
              <button className="host-btn" onClick={() => onPhase("category")} type="button">
                Back to category
              </button>
              <button className="host-btn" onClick={onLockWagers} type="button">
                Lock wagers & show clue
              </button>
            </>
          ) : null}
          {phase === "clue" ? (
            <button
              className="host-btn"
              onClick={() => onShowAnswer(!showAnswer)}
              type="button"
            >
              {showAnswer ? "Hide answer" : "Show answer"}
            </button>
          ) : null}
        </div>
      </div>

      <div className="overlay-body">
        {phase === "category" ? (
          <>
            <p className="final-copy">The category is</p>
            <p className="clue-text">{data.category}</p>
          </>
        ) : null}

        {phase === "wagers" ? (
          <div className="final-wagers">
            {teams.map((team, index) => (
              <div className="final-wager-card" key={team.name}>
                <h3>{team.name}</h3>
                <p>{formatMoney(team.score)}</p>
                <WagerInput
                  autoFocus={index === 0}
                  disabled={locked}
                  onChange={(value) => onWager(index, value)}
                  value={wagers[index] ?? 0}
                />
                <p className="max-hint">Max {formatMoney(maxFinalWager(team.score))}</p>
              </div>
            ))}
          </div>
        ) : null}

        {phase === "clue" ? (
          <>
            <p className="clue-text">{data.question}</p>
            {showAnswer ? <p className="answer-text">{data.answer}</p> : null}
            {allJudged ? (
              <div className="final-wagers">
                {teams.map((team, index) => (
                  <div className="final-wager-card" key={team.name}>
                    <h3>{team.name}</h3>
                    <p>
                      {judgments[index] === "correct" ? "+" : "−"}
                      {formatMoney(wagers[index] ?? 0)}
                    </p>
                    <p>{formatMoney(team.score)}</p>
                  </div>
                ))}
              </div>
            ) : null}
          </>
        ) : null}
      </div>

      {phase === "clue" ? (
        <div className="team-actions">
          {teams.map((team, index) => (
            <div className="team-action" key={team.name}>
              <span className="label">{team.name}</span>
              <div className="team-action-buttons">
                <button
                  className={`judge-btn correct${judgments[index] === "correct" ? " active" : ""}`}
                  onClick={() => onJudge(index, "correct")}
                  type="button"
                >
                  Correct
                </button>
                <button
                  className={`judge-btn wrong${judgments[index] === "wrong" ? " active" : ""}`}
                  onClick={() => onJudge(index, "wrong")}
                  type="button"
                >
                  Wrong
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
