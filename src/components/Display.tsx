import { useEffect, useRef, useState } from "react";
import { clueFontSize, formatMoney, imageSrc, rowCount } from "../lib/content";
import { useCountdown, useFx } from "../lib/hooks";
import { playFx, playTick, playTimeUp } from "../lib/sound";
import { clueAt, liveValue } from "../state/game";
import type { Store } from "../state/store";
import { cellKey } from "../types";
import { Confetti } from "./Confetti";
import { Scoreboard } from "./Scoreboard";

type Props = {
  store: Store;
  /** Board cells are clickable (single-screen mode). */
  interactive: boolean;
  /** This window makes sound. */
  sound: boolean;
  /** Team scores can be clicked to fix them. */
  editableScores: boolean;
};

/** Everything the room sees on the TV. Never shows an answer until the host reveals it. */
export function Display({ store, interactive, sound, editableScores }: Props) {
  const { game } = store;

  useFx(game.fx, (fx) => {
    if (sound && !game.muted) playFx(fx.kind);
  });

  return (
    <div className={`display stage-${game.stage}`}>
      <div className="display-main">
        {game.stage === "lobby" && <Lobby store={store} />}
        {game.stage === "round" && <RoundView store={store} interactive={interactive} sound={sound} />}
        {game.stage === "final" && <FinalView store={store} sound={sound} />}
        {game.stage === "winner" && <Winner store={store} />}
      </div>
      {game.stage !== "winner" && (
        <Scoreboard store={store} editable={editableScores} />
      )}
    </div>
  );
}

// ---------- Lobby ----------

function Lobby({ store }: { store: Store }) {
  return (
    <div className="lobby">
      <div className="lobby-glow" aria-hidden />
      <p className="eyebrow">Welcome to</p>
      <h1 className="lobby-title">{store.content.title}</h1>
      <p className="lobby-sub">Pick your team. Game starts soon.</p>
    </div>
  );
}

// ---------- Round board + clue ----------

function RoundView({ store, interactive, sound }: { store: Store; interactive: boolean; sound: boolean }) {
  const { game, content, dispatch } = store;
  const round = content.rounds[game.roundIndex];
  const [intro, setIntro] = useState<number | null>(null);

  useFx(game.fx, (fx) => {
    if (fx.kind === "round") setIntro(fx.id);
  });
  useEffect(() => {
    if (intro === null) return;
    const id = window.setTimeout(() => setIntro(null), 2300);
    return () => window.clearTimeout(id);
  }, [intro]);

  if (!round) return <div className="empty-note">This round has no clues yet. Open the editor to add some.</div>;

  const rows = rowCount(round);
  const cols = round.categories.length;

  return (
    <div className="round-view">
      <div
        className="board"
        key={`${game.roundIndex}-${intro ?? "x"}`}
        style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, gridTemplateRows: `auto repeat(${rows}, 1fr)` }}
      >
        {round.categories.map((cat, c) => (
          <div className="cat-cell" key={`h${c}`} style={{ ["--d" as string]: `${c * 70}ms` }}>
            <span>{cat.name}</span>
          </div>
        ))}
        {Array.from({ length: rows }, (_, q) =>
          round.categories.map((cat, c) => {
            const clue = cat.clues[q];
            const cell = { r: game.roundIndex, c, q };
            const used = !clue || game.used.includes(cellKey(cell));
            const delay = 250 + ((c * 7 + q * 13) % 17) * 45;
            return (
              <button
                key={`${c}-${q}`}
                className={`cell${used ? " used" : ""}`}
                disabled={used || !interactive || Boolean(game.clue)}
                onClick={() => dispatch({ type: "openCell", cell })}
                style={{ ["--d" as string]: `${delay}ms` }}
                type="button"
                aria-label={clue ? `${cat.name} for ${formatMoney(clue.value)}` : "empty"}
              >
                {!used && clue ? formatMoney(clue.value) : ""}
              </button>
            );
          }),
        )}
      </div>

      {game.clue && <ClueStage store={store} cols={cols} rows={rows} sound={sound} />}

      {intro !== null && (
        <div className="round-intro" key={intro}>
          <span className="eyebrow">Round {game.roundIndex + 1}</span>
          <h2>{round.name}</h2>
        </div>
      )}
    </div>
  );
}

function ClueStage({ store, cols, rows, sound }: { store: Store; cols: number; rows: number; sound: boolean }) {
  const { game, content } = store;
  const active = game.clue!;
  const clue = clueAt(content, active);
  const category = content.rounds[active.r]?.categories[active.c];
  const origin = `${((active.c + 0.5) / cols) * 100}% ${((active.q + 1) / (rows + 1)) * 100}%`;
  const dd = active.dd;
  const ddTeam = dd?.team != null ? game.teams[dd.team] : null;

  if (!clue) return null;

  if (dd && dd.step !== "live") {
    return (
      <div className="clue-stage dd-stage" style={{ transformOrigin: origin }}>
        {dd.step === "splash" ? (
          <h2 className="dd-title">
            <span>Daily</span>
            <span>Double!</span>
          </h2>
        ) : (
          <div className="dd-info">
            <p className="eyebrow">Daily Double · {category?.name}</p>
            <h2 className="dd-wager-line">
              {ddTeam ? `${ddTeam.name} is making a wager…` : "Who found it?"}
            </h2>
          </div>
        )}
      </div>
    );
  }

  const value = liveValue(game, content);
  const lockedOut = active.judgments
    .map((j, i) => (j === "wrong" ? game.teams[i]?.name : null))
    .filter(Boolean);

  return (
    <div className="clue-stage" style={{ transformOrigin: origin }} key={`${active.r}-${active.c}-${active.q}`}>
      <div className="clue-head">
        <span>{category?.name}</span>
        <span className="clue-value">
          {dd ? `Daily Double · ${ddTeam?.name} · ${formatMoney(value)}` : formatMoney(value)}
        </span>
      </div>
      <div className="clue-body">
        {clue.image && <img className="clue-image" src={imageSrc(clue.image)} alt="" />}
        <p className="clue-text" style={{ fontSize: clueFontSize(clue.clue, Boolean(clue.image)) }}>
          {clue.clue}
        </p>
        {active.revealed && <p className="answer-text">{clue.answer}</p>}
      </div>
      <div className="clue-foot">
        {lockedOut.length > 0 && !dd && (
          <div className="locked-list">
            {lockedOut.map((name) => (
              <span key={name}>✗ {name}</span>
            ))}
          </div>
        )}
        <TimerBar endsAt={active.timerEndsAt} seconds={content.timerSeconds} sound={sound && !game.muted} />
      </div>
    </div>
  );
}

export function TimerBar({ endsAt, seconds, sound }: { endsAt: number | null; seconds: number; sound: boolean }) {
  const left = useCountdown(endsAt);
  const lastSecond = useRef<number | null>(null);

  useEffect(() => {
    if (left === null) {
      lastSecond.current = null;
      return;
    }
    const s = Math.ceil(left / 1000);
    if (lastSecond.current === s) return;
    const prev = lastSecond.current;
    lastSecond.current = s;
    if (!sound || prev === null) return;
    if (s === 0) playTimeUp();
    else if (s <= 5) playTick(s <= 3);
  }, [left, sound]);

  if (left === null || seconds <= 0) return null;
  const pct = Math.min(100, (left / (seconds * 1000)) * 100);
  const s = Math.ceil(left / 1000);
  return (
    <div className={`timer${s <= 3 ? " urgent" : ""}${left === 0 ? " done" : ""}`}>
      <div className="timer-track">
        <div className="timer-fill" style={{ width: `${pct}%` }} />
      </div>
      <span className="timer-num">{left === 0 ? "Time!" : s}</span>
    </div>
  );
}

// ---------- Final round ----------

function FinalView({ store, sound }: { store: Store; sound: boolean }) {
  const { game, content } = store;
  const final = content.final;
  const f = game.final;
  if (!final) return null;

  return (
    <div className="final-view">
      <p className="eyebrow">Final Round · {final.category}</p>

      {f.step === "category" && (
        <div className="final-center">
          <p className="final-lead">The category is</p>
          <h2 className="final-category">{final.category}</h2>
          <p className="final-lead small">Teams: decide how much you'll risk.</p>
        </div>
      )}

      {f.step === "wagers" && (
        <div className="final-center">
          <h2 className="final-category">{final.category}</h2>
          <p className="final-lead small">Write your wager and hand it to the host.</p>
          <div className="final-teams">
            {game.teams.map((t, i) => (
              <div className={`final-team${f.wagers[i] !== null ? " in" : ""}`} key={i} data-team={i}>
                <h3>{t.name}</h3>
                <p>{f.wagers[i] !== null ? "Wager locked ✓" : "Thinking…"}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {(f.step === "clue" || f.step === "judge") && (
        <div className="final-clue">
          {final.image && <img className="clue-image" src={imageSrc(final.image)} alt="" />}
          <p
            className="clue-text"
            style={{ fontSize: f.step === "judge" ? "3.4vmin" : clueFontSize(final.clue, Boolean(final.image)) }}
          >
            {final.clue}
          </p>
          {f.showAnswer && <p className="answer-text">{final.answer}</p>}
          {f.step === "clue" && (
            <TimerBar endsAt={f.timerEndsAt} seconds={content.finalTimerSeconds} sound={sound && !game.muted} />
          )}
          {f.step === "judge" && (
            <div className="final-teams">
              {game.teams.map((t, i) => {
                const j = f.judgments[i];
                const w = f.wagers[i] ?? 0;
                return (
                  <div className={`final-team${j ? ` judged ${j}` : ""}`} key={i} data-team={i}>
                    <h3>{t.name}</h3>
                    <p className="final-result">
                      {j === null ? "?" : `${j === "correct" ? "+" : "−"}${formatMoney(w)}`}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ---------- Winner ----------

function Winner({ store }: { store: Store }) {
  const ranked = store.game.teams
    .map((t, i) => ({ ...t, i }))
    .sort((a, b) => b.score - a.score);
  const top = ranked[0]?.score ?? 0;
  const winners = ranked.filter((t) => t.score === top);

  return (
    <div className="winner">
      <Confetti />
      <p className="eyebrow">{store.content.title}</p>
      <h1 className="winner-title">
        {winners.length > 1 ? `It's a tie!` : `${winners[0]?.name} wins!`}
      </h1>
      <ol className="podium">
        {ranked.map((t, place) => (
          <li key={t.i} data-team={t.i} className={t.score === top ? "first" : ""}>
            <span className="place">{ranked.findIndex((x) => x.score === t.score) + 1 || place + 1}</span>
            <span className="name">{t.name}</span>
            <span className={`score${t.score < 0 ? " negative" : ""}`}>{formatMoney(t.score)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
