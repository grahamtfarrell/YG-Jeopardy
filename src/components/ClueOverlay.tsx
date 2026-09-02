import { formatMoney } from "../types";
import type { Judgment, OpenClue, Team } from "../types";

type ClueOverlayProps = {
  clue: OpenClue;
  teams: Team[];
  judgments: Judgment[];
  showAnswer: boolean;
  dailyDoubleTeamIndex: number | null;
  dailyDoubleWager: number | null;
  onShowAnswer: (show: boolean) => void;
  onCorrect: (teamIndex: number) => void;
  onWrong: (teamIndex: number) => void;
  onNobody: () => void;
  onCancel: () => void;
};

export function ClueOverlay({
  clue,
  teams,
  judgments,
  showAnswer,
  dailyDoubleTeamIndex,
  dailyDoubleWager,
  onShowAnswer,
  onCorrect,
  onWrong,
  onNobody,
  onCancel,
}: ClueOverlayProps) {
  const displayValue = clue.isDailyDouble
    ? (dailyDoubleWager ?? clue.value)
    : clue.value;
  const noJudgments = judgments.every((judgment) => judgment === null);

  return (
    <div className="overlay" role="dialog" aria-label="Clue">
      <div className="overlay-top">
        <div className="overlay-meta">
          {clue.isDailyDouble ? "Daily Double" : clue.categoryName} &nbsp;·&nbsp;{" "}
          {formatMoney(displayValue)}
        </div>
        <div className="overlay-controls">
          <button
            className="host-btn"
            onClick={() => onShowAnswer(!showAnswer)}
            type="button"
          >
            {showAnswer ? "Hide answer" : "Show answer"}
          </button>
          {noJudgments ? (
            <button className="host-btn" onClick={onCancel} type="button">
              Back
            </button>
          ) : null}
          <button className="host-btn" onClick={onNobody} type="button">
            No one
          </button>
        </div>
      </div>

      <div className="overlay-body">
        <p className="clue-text">{clue.question}</p>
        {showAnswer ? <p className="answer-text">{clue.answer}</p> : null}
      </div>

      <div className="compact-scores">
        {teams.map((team) => (
          <span key={team.name}>
            {team.name}: {formatMoney(team.score)}
          </span>
        ))}
      </div>

      <div className="team-actions">
        {teams.map((team, index) => {
          const lockedOut =
            (clue.isDailyDouble && dailyDoubleTeamIndex !== index) ||
            judgments[index] === "wrong";
          const canAnswer =
            !clue.isDailyDouble || dailyDoubleTeamIndex === index;

          return (
            <div
              className={`team-action${lockedOut && judgments[index] !== "wrong" ? " locked" : ""}`}
              key={team.name}
            >
              <span className="label">{team.name}</span>
              <div className="team-action-buttons">
                <button
                  className="judge-btn correct"
                  disabled={!canAnswer || judgments[index] === "wrong"}
                  onClick={() => onCorrect(index)}
                  type="button"
                >
                  Correct
                </button>
                <button
                  className={`judge-btn wrong${judgments[index] === "wrong" ? " active" : ""}`}
                  disabled={!canAnswer}
                  onClick={() => onWrong(index)}
                  type="button"
                >
                  Wrong
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
