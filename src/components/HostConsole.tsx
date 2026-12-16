import { useState } from "react";
import { formatMoney, imageSrc, rowCount } from "../lib/content";
import { clueAt, roundComplete } from "../state/game";
import type { Store } from "../state/store";
import { cellKey } from "../types";
import { HostControls } from "./HostControls";
import { ScorePopover } from "./Scoreboard";

type Props = {
  store: Store;
  onEdit: () => void;
  onHelp: () => void;
  onOpenTv: () => void;
  onExit: () => void;
};

/**
 * The host's private screen (laptop). Shows answers and Daily Double spots.
 * The TV window mirrors every action automatically.
 */
export function HostConsole({ store, onEdit, onHelp, onOpenTv, onExit }: Props) {
  const { game, content, dispatch } = store;
  const [scoreFor, setScoreFor] = useState<number | null>(null);
  const round = content.rounds[game.roundIndex];
  const activeClue = game.clue ? clueAt(content, game.clue) : null;

  return (
    <div className="console">
      <header className="console-bar">
        <div className="console-title">
          <span className="badge">HOST</span>
          <strong>{content.title}</strong>
          <span className="muted">
            {game.stage === "lobby" && "Lobby"}
            {game.stage === "round" && `Round ${game.roundIndex + 1}: ${round?.name ?? ""}`}
            {game.stage === "final" && "Final round"}
            {game.stage === "winner" && "Winner"}
          </span>
        </div>
        <div className="console-actions">
          <button className="btn primary" onClick={onOpenTv} type="button">
            📺 Open TV window
          </button>
          <button className="btn" onClick={onEdit} type="button">
            ✎ Edit clues
          </button>
          <ResetMenu store={store} />
          <button
            className="btn ghost"
            onClick={onExit}
            type="button"
            title="Go back to the normal one-screen view (board + control bar). The game keeps going."
          >
            ✕ Exit host screen
          </button>
        </div>
      </header>

      <div className="console-grid">
        <section className="panel now-panel">
          {activeClue && game.clue && (!game.clue.dd || game.clue.dd.step === "live") && (
            <div className="host-clue">
              <span className="eyebrow">
                {round?.categories[game.clue.c]?.name} · {formatMoney(activeClue.value)}
                {game.clue.dd && " · Daily Double"}
              </span>
              <p>{activeClue.clue}</p>
              {activeClue.image && <img className="host-clue-image" src={imageSrc(activeClue.image)} alt="" />}
            </div>
          )}
          {game.stage === "final" && content.final && game.final.step !== "category" && (
            <div className="host-clue">
              <span className="eyebrow">Final · {content.final.category}</span>
              <p>{content.final.clue}</p>
            </div>
          )}
          <HostControls store={store} isPrivate onEdit={onEdit} onHelp={onHelp} />
        </section>

        <section className="panel board-panel">
          {game.stage === "round" && round ? (
            <>
              <div className="panel-head">
                <strong>Board</strong>
                <span className="muted">
                  {roundComplete(game, content) ? "Cleared" : "Click a clue to open it on the TV. ★ = Daily Double. Right-click to mark played/unplayed."}
                </span>
              </div>
              <div
                className="mini-board"
                style={{
                  gridTemplateColumns: `repeat(${round.categories.length}, 1fr)`,
                }}
              >
                {round.categories.map((cat, c) => (
                  <div className="mini-cat" key={`h${c}`}>
                    {cat.name}
                  </div>
                ))}
                {Array.from({ length: rowCount(round) }, (_, q) =>
                  round.categories.map((cat, c) => {
                    const clue = cat.clues[q];
                    const cell = { r: game.roundIndex, c, q };
                    const used = game.used.includes(cellKey(cell));
                    const open = game.clue && game.clue.c === c && game.clue.q === q;
                    if (!clue) return <div key={`${c}-${q}`} />;
                    return (
                      <button
                        key={`${c}-${q}`}
                        className={`mini-cell${used ? " used" : ""}${open ? " open" : ""}`}
                        disabled={Boolean(game.clue) && !open}
                        onClick={() => !used && dispatch({ type: "openCell", cell })}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          if (!game.clue) dispatch({ type: "toggleUsed", cell });
                        }}
                        title={clue.clue}
                        type="button"
                      >
                        {formatMoney(clue.value)}
                        {clue.dailyDouble && <span className="dd-star">★</span>}
                      </button>
                    );
                  }),
                )}
              </div>
            </>
          ) : (
            <div className="panel-empty">
              {game.stage === "lobby" && "Name the teams, then press Start game. Open the TV window first and drag it to the TV."}
              {game.stage === "final" && "Final round in progress."}
              {game.stage === "winner" && "Game over. 🎉"}
            </div>
          )}
        </section>

        <section className="panel teams-panel">
          <div className="panel-head">
            <strong>Scores</strong>
            <span className="muted">Click a score to fix it</span>
          </div>
          {game.teams.map((t, i) => (
            <div className="team-row" key={i} data-team={i}>
              <input
                className="input team-row-name"
                defaultValue={t.name}
                key={t.name}
                onBlur={(e) => dispatch({ type: "renameTeam", team: i, name: e.target.value })}
                onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                aria-label={`Team ${i + 1} name`}
              />
              <button
                className={`team-row-score${t.score < 0 ? " negative" : ""}`}
                onClick={() => setScoreFor(scoreFor === i ? null : i)}
                type="button"
              >
                {formatMoney(t.score)}
              </button>
              {scoreFor === i && <ScorePopover store={store} team={i} onClose={() => setScoreFor(null)} />}
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}

function ResetMenu({ store }: { store: Store }) {
  const { dispatch } = store;
  return (
    <select
      className="input select"
      value=""
      onChange={(e) => {
        const v = e.target.value;
        e.target.value = "";
        if (v === "lobby") dispatch({ type: "backToLobby" });
        if (v === "new" && window.confirm("Start a new game? Scores reset; team names stay.")) dispatch({ type: "newGame" });
        if (v === "wipe" && window.confirm("Reset everything, including team names?")) store.hardReset();
      }}
      aria-label="Game menu"
    >
      <option value="" disabled>
        Game ▾
      </option>
      <option value="lobby">Show title screen</option>
      <option value="new">New game (keep teams)</option>
      <option value="wipe">Reset everything</option>
    </select>
  );
}
