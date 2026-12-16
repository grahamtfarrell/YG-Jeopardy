import { useState } from "react";
import { formatMoney } from "../lib/content";
import { toggleFullscreen } from "../lib/hooks";
import {
  MAX_TEAMS,
  MIN_TEAMS,
  clueAt,
  ddMaxWager,
  finalMaxWager,
  liveValue,
  roundComplete,
} from "../state/game";
import type { Store } from "../state/store";

type Props = {
  store: Store;
  /** True on the host's own screen: answers, Daily Double spots and wagers are shown. */
  isPrivate: boolean;
  onEdit: () => void;
  onHelp: () => void;
};

/** Context-aware controls: what you can do right now, and nothing else. */
export function HostControls({ store, isPrivate, onEdit, onHelp }: Props) {
  const { game } = store;

  let body: React.ReactNode;
  if (game.stage === "lobby") body = <LobbyControls store={store} onEdit={onEdit} />;
  else if (game.stage === "round" && game.clue) body = <ClueControls store={store} isPrivate={isPrivate} />;
  else if (game.stage === "round") body = <BoardControls store={store} />;
  else if (game.stage === "final") body = <FinalControls store={store} isPrivate={isPrivate} />;
  else body = <WinnerControls store={store} />;

  return (
    <div className="host-controls">
      <div className="hc-main">{body}</div>
      <div className="hc-utility">
        <button className="btn ghost" disabled={!store.canUndo} onClick={store.undo} type="button" title="Undo (⌘Z)">
          ↶ Undo
        </button>
        <button
          className="btn ghost"
          onClick={() => store.dispatch({ type: "toggleMute" })}
          type="button"
          title="Sound (M)"
        >
          {game.muted ? "🔇" : "🔊"}
        </button>
        <button className="btn ghost" onClick={toggleFullscreen} type="button" title="Fullscreen (F)">
          ⛶
        </button>
        <button className="btn ghost" onClick={onHelp} type="button" title="Shortcuts (?)">
          ?
        </button>
      </div>
    </div>
  );
}

// ---------- Lobby ----------

function LobbyControls({ store, onEdit }: { store: Store; onEdit: () => void }) {
  const { game, dispatch } = store;
  const inProgress = game.used.length > 0 || game.teams.some((t) => t.score !== 0);
  return (
    <>
      <div className="team-editor">
        <span className="team-editor-label">✎ Team names:</span>
        {game.teams.map((t, i) => (
          <div className="team-edit" key={`${i}-${game.teams.length}`} data-team={i}>
            <input
              className="input"
              defaultValue={t.name}
              key={t.name}
              maxLength={24}
              placeholder={`Team ${i + 1}`}
              onFocus={(e) => e.currentTarget.select()}
              aria-label={`Team ${i + 1} name`}
              onBlur={(e) => dispatch({ type: "renameTeam", team: i, name: e.target.value })}
              onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            />
            {game.teams.length > MIN_TEAMS && (
              <button
                className="btn icon ghost"
                onClick={() => dispatch({ type: "removeTeam", team: i })}
                type="button"
                aria-label={`Remove ${t.name}`}
              >
                ×
              </button>
            )}
          </div>
        ))}
        {game.teams.length < MAX_TEAMS && (
          <button className="btn ghost" onClick={() => dispatch({ type: "addTeam" })} type="button">
            + Team
          </button>
        )}
      </div>
      <div className="hc-actions">
        <button className="btn" onClick={onEdit} type="button">
          ✎ Edit clues
        </button>
        {inProgress && (
          <button className="btn primary big" onClick={() => dispatch({ type: "resume", stage: "round" })} type="button">
            Resume game ▶
          </button>
        )}
        <button
          className={`btn ${inProgress ? "" : "primary big"}`}
          onClick={() => {
            if (inProgress && !window.confirm("Start over? Scores go back to $0.")) return;
            dispatch({ type: "start" });
          }}
          type="button"
        >
          {inProgress ? "Start over" : "Start game ▶"}
        </button>
      </div>
    </>
  );
}

// ---------- Board (no clue open) ----------

function BoardControls({ store }: { store: Store }) {
  const { game, content, dispatch } = store;
  const isLast = game.roundIndex >= content.rounds.length - 1;
  const done = roundComplete(game, content);
  const next = isLast
    ? content.final
      ? { label: "Final round →", action: () => dispatch({ type: "goFinal" }) }
      : { label: "Finish game →", action: () => dispatch({ type: "finish" }) }
    : {
        label: `${content.rounds[game.roundIndex + 1]?.name || "Next round"} →`,
        action: () => dispatch({ type: "goRound", round: game.roundIndex + 1 }),
      };

  return (
    <>
      <div className="hc-status">
        <strong>{content.rounds[game.roundIndex]?.name}</strong>
        <span>{done ? "Board cleared!" : "Pick a clue on the board."}</span>
      </div>
      <div className="hc-actions">
        {content.rounds.length > 1 && (
          <select
            className="input select"
            value={game.roundIndex}
            onChange={(e) => dispatch({ type: "goRound", round: Number(e.target.value) })}
            aria-label="Jump to round"
          >
            {content.rounds.map((r, i) => (
              <option key={i} value={i}>
                Round {i + 1}: {r.name}
              </option>
            ))}
          </select>
        )}
        <button className={`btn ${done ? "primary big pulse" : ""}`} onClick={next.action} type="button">
          {next.label}
        </button>
      </div>
    </>
  );
}

// ---------- A clue is open ----------

function ClueControls({ store, isPrivate }: { store: Store; isPrivate: boolean }) {
  const { game, content, dispatch } = store;
  const active = game.clue!;
  const clue = clueAt(content, active);
  const dd = active.dd;
  const value = liveValue(game, content);

  const answer = isPrivate && clue ? (
    <div className="host-answer">
      <span className="eyebrow">Answer</span>
      <strong>{clue.answer || "—"}</strong>
    </div>
  ) : null;

  if (dd?.step === "splash") {
    return (
      <>
        <div className="hc-status">
          <strong>Daily Double!</strong>
          <span>Let the room react, then continue.</span>
        </div>
        <div className="hc-actions">
          <button className="btn ghost" onClick={() => dispatch({ type: "ddBack" })} type="button">
            Back
          </button>
          <button className="btn primary big" onClick={() => dispatch({ type: "ddContinue" })} type="button">
            Continue ↵
          </button>
        </div>
      </>
    );
  }

  if (dd?.step === "team") {
    return (
      <>
        <div className="hc-status">
          <strong>Which team picked it?</strong>
        </div>
        <div className="hc-actions">
          {game.teams.map((t, i) => (
            <button
              key={i}
              className="btn team-btn"
              data-team={i}
              onClick={() => dispatch({ type: "ddPickTeam", team: i })}
              type="button"
            >
              <kbd>{i + 1}</kbd> {t.name}
            </button>
          ))}
          <button className="btn ghost" onClick={() => dispatch({ type: "ddBack" })} type="button">
            Back
          </button>
        </div>
      </>
    );
  }

  if (dd?.step === "wager" && dd.team !== null) {
    return <DDWager store={store} team={dd.team} isPrivate={isPrivate} />;
  }

  const ddDone = Boolean(dd && active.judgments.some((j) => j));

  return (
    <>
      {answer}
      <div className="judge-row">
        {game.teams.map((t, i) => {
          const j = active.judgments[i];
          const eligible = !dd || dd.team === i;
          if (!eligible) return null;
          return (
            <div className={`judge${j === "wrong" ? " is-wrong" : ""}`} key={i} data-team={i}>
              <span className="judge-name">{t.name}</span>
              <button
                className="btn ok"
                disabled={j === "wrong" || ddDone}
                onClick={() => dispatch({ type: "correct", team: i })}
                type="button"
                title={`Correct (${i + 1})`}
              >
                ✓ <span className="kbd-hint">{i + 1}</span>
              </button>
              <button
                className={`btn bad${j === "wrong" ? " active" : ""}`}
                disabled={ddDone}
                onClick={() => dispatch({ type: "wrong", team: i })}
                type="button"
                title={`Wrong (Shift+${i + 1})`}
              >
                ✗ <span className="kbd-hint">⇧{i + 1}</span>
              </button>
            </div>
          );
        })}
      </div>
      <div className="hc-actions">
        <span className="hc-value">{formatMoney(value)}</span>
        {content.timerSeconds > 0 && !active.revealed && (
          <button
            className="btn"
            onClick={() =>
              dispatch(active.timerEndsAt ? { type: "stopTimer" } : { type: "startTimer", seconds: content.timerSeconds })
            }
            type="button"
          >
            {active.timerEndsAt ? "■ Stop timer" : `⏱ ${content.timerSeconds}s`} <span className="kbd-hint">T</span>
          </button>
        )}
        <button className="btn" onClick={() => dispatch({ type: "toggleReveal" })} type="button">
          {active.revealed ? "Hide answer" : "Show answer"} <span className="kbd-hint">Space</span>
        </button>
        <button className="btn primary" onClick={() => dispatch({ type: "closeClue" })} type="button">
          {active.judgments.some((j) => j) || active.revealed ? "Back to board" : "No one got it"}{" "}
          <span className="kbd-hint">↵</span>
        </button>
        {!ddDone && (
          <button
            className="btn ghost"
            onClick={() => dispatch(dd ? { type: "ddBack" } : { type: "cancelClue" })}
            type="button"
            title="Opened the wrong clue? Put it back (Esc)"
          >
            {dd ? "Back" : "Put back"} <span className="kbd-hint">Esc</span>
          </button>
        )}
      </div>
    </>
  );
}

function DDWager({ store, team, isPrivate }: { store: Store; team: number; isPrivate: boolean }) {
  const { game, content, dispatch } = store;
  const [text, setText] = useState("");
  const max = ddMaxWager(game, content, team);
  const n = Number(text);
  const valid = text !== "" && n >= 5 && n <= max;

  return (
    <form
      className="wager-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) dispatch({ type: "ddWager", wager: n });
      }}
    >
      <div className="hc-status">
        <strong>{game.teams[team].name}'s wager</strong>
        <span>
          {formatMoney(game.teams[team].score)} now · $5 to {formatMoney(max)}
        </span>
      </div>
      <div className="hc-actions">
        <input
          autoFocus
          className={`input wager-input${isPrivate ? "" : " masked"}`}
          inputMode="numeric"
          placeholder="Wager"
          value={text}
          onChange={(e) => setText(e.target.value.replace(/\D/g, ""))}
          aria-label="Daily Double wager"
        />
        <button className="btn" type="button" onClick={() => setText(String(max))}>
          All in
        </button>
        <button className="btn primary big" type="submit" disabled={!valid}>
          Show clue ↵
        </button>
        <button className="btn ghost" type="button" onClick={() => dispatch({ type: "ddBack" })}>
          Back
        </button>
      </div>
    </form>
  );
}

// ---------- Final ----------

function FinalControls({ store, isPrivate }: { store: Store; isPrivate: boolean }) {
  const { game, content, dispatch } = store;
  const f = game.final;
  const final = content.final;
  const allWagers = f.wagers.every((w) => w !== null);
  const allJudged = f.judgments.every((j) => j !== null);

  if (f.step === "category") {
    return (
      <>
        <div className="hc-status">
          <strong>Final round</strong>
          <span>Read the category. Teams with $0 or less can still answer, but wager $0.</span>
        </div>
        <div className="hc-actions">
          <button className="btn primary big" onClick={() => dispatch({ type: "finalStep", step: "wagers" })} type="button">
            Collect wagers →
          </button>
        </div>
      </>
    );
  }

  if (f.step === "wagers") {
    return (
      <>
        <div className="final-wager-inputs">
          {game.teams.map((t, i) => (
            <label key={i} className="final-wager-input" data-team={i}>
              <span>{t.name}</span>
              <input
                className={`input wager-input${isPrivate ? "" : " masked"}`}
                inputMode="numeric"
                placeholder="0"
                value={f.wagers[i] ?? ""}
                onChange={(e) => {
                  const v = e.target.value.replace(/\D/g, "");
                  dispatch({ type: "finalWager", team: i, wager: v === "" ? null : Number(v) });
                }}
              />
              <small>max {formatMoney(finalMaxWager(t.score))}</small>
            </label>
          ))}
        </div>
        <div className="hc-actions">
          <button className="btn ghost" onClick={() => dispatch({ type: "finalStep", step: "category" })} type="button">
            Back
          </button>
          <button
            className="btn primary big"
            onClick={() => {
              if (!allWagers && !window.confirm("Some teams have no wager. Count them as $0?")) return;
              game.teams.forEach((_, i) => {
                if (f.wagers[i] === null) dispatch({ type: "finalWager", team: i, wager: 0 });
              });
              dispatch({ type: "finalStep", step: "clue" });
            }}
            type="button"
          >
            Lock wagers & show clue →
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      {isPrivate && final && (
        <div className="host-answer">
          <span className="eyebrow">Answer</span>
          <strong>{final.answer}</strong>
        </div>
      )}
      <div className="judge-row">
        {game.teams.map((t, i) => {
          const j = f.judgments[i];
          return (
            <div className={`judge${j ? ` is-${j}` : ""}`} key={i} data-team={i}>
              <span className="judge-name">
                {t.name}
                {isPrivate && <small> · {formatMoney(f.wagers[i] ?? 0)}</small>}
              </span>
              <button
                className={`btn ok${j === "correct" ? " active" : ""}`}
                onClick={() => dispatch({ type: "finalJudge", team: i, judgment: "correct" })}
                type="button"
              >
                ✓
              </button>
              <button
                className={`btn bad${j === "wrong" ? " active" : ""}`}
                onClick={() => dispatch({ type: "finalJudge", team: i, judgment: "wrong" })}
                type="button"
              >
                ✗
              </button>
            </div>
          );
        })}
      </div>
      <div className="hc-actions">
        {f.step === "clue" && content.finalTimerSeconds > 0 && (
          <button
            className="btn"
            onClick={() => dispatch({ type: "finalTimer", seconds: f.timerEndsAt ? 0 : content.finalTimerSeconds })}
            type="button"
          >
            {f.timerEndsAt ? "■ Stop timer" : `⏱ ${content.finalTimerSeconds}s`}
          </button>
        )}
        <button className="btn" onClick={() => dispatch({ type: "finalToggleAnswer" })} type="button">
          {f.showAnswer ? "Hide answer" : "Show answer"}
        </button>
        <button
          className={`btn ${allJudged ? "primary big pulse" : ""}`}
          onClick={() => dispatch({ type: "finish" })}
          type="button"
        >
          Show winner 🏆
        </button>
      </div>
    </>
  );
}

// ---------- Winner ----------

function WinnerControls({ store }: { store: Store }) {
  const { dispatch, content } = store;
  return (
    <>
      <div className="hc-status">
        <strong>Game over!</strong>
      </div>
      <div className="hc-actions">
        <button
          className="btn ghost"
          onClick={() => dispatch({ type: "resume", stage: content.final ? "final" : "round" })}
          type="button"
        >
          Back
        </button>
        <button
          className="btn primary"
          onClick={() => {
            if (window.confirm("Start a new game? Scores reset; team names stay.")) dispatch({ type: "newGame" });
          }}
          type="button"
        >
          New game
        </button>
      </div>
    </>
  );
}
