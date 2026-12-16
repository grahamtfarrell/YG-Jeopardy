import { useEffect, useState } from "react";
import { formatMoney } from "../lib/content";
import { useAnimatedNumber, useFx } from "../lib/hooks";
import type { Store } from "../state/store";
import type { Fx, Team } from "../types";

export function Scoreboard({ store, editable }: { store: Store; editable: boolean }) {
  const { game } = store;
  const scores = game.teams.map((t) => t.score);
  const best = Math.max(...scores);
  const leader = best > 0 && scores.filter((s) => s === best).length === 1 ? scores.indexOf(best) : -1;
  const [editing, setEditing] = useState<number | null>(null);

  return (
    <div className="scoreboard" style={{ gridTemplateColumns: `repeat(${game.teams.length}, 1fr)` }}>
      {game.teams.map((team, i) => (
        <TeamCard
          key={i}
          index={i}
          team={team}
          fx={game.fx}
          leader={leader === i && game.stage !== "lobby"}
          onClick={editable ? () => setEditing(editing === i ? null : i) : undefined}
          onRename={editable ? (name) => store.dispatch({ type: "renameTeam", team: i, name }) : undefined}
        >
          {editing === i && (
            <ScorePopover store={store} team={i} onClose={() => setEditing(null)} />
          )}
        </TeamCard>
      ))}
    </div>
  );
}

function TeamCard({
  team,
  index,
  fx,
  leader,
  onClick,
  onRename,
  children,
}: {
  team: Team;
  index: number;
  fx: Fx;
  leader: boolean;
  onClick?: () => void;
  onRename?: (name: string) => void;
  children?: React.ReactNode;
}) {
  const shown = useAnimatedNumber(team.score);
  const [flash, setFlash] = useState<{ id: number; delta: number } | null>(null);

  useFx(fx, (f) => {
    if (f.team === index && f.delta && ["correct", "wrong", "adjust"].includes(f.kind)) {
      setFlash({ id: f.id, delta: f.delta });
    }
  });
  useEffect(() => {
    if (!flash) return;
    const t = window.setTimeout(() => setFlash(null), 1600);
    return () => window.clearTimeout(t);
  }, [flash]);

  return (
    <div
      className={`team-card${leader ? " leader" : ""}`}
      data-team={index}
    >
      {flash && <span className={`flash-layer ${flash.delta > 0 ? "up" : "down"}`} key={`f${flash.id}`} />}
      <div className="team-name">
        {leader && <span className="crown" aria-label="leader">★</span>}
        {onRename ? (
          <input
            className="team-name-input"
            defaultValue={team.name}
            key={team.name}
            maxLength={24}
            title="Click to rename"
            aria-label={`Rename ${team.name}`}
            onFocus={(e) => e.currentTarget.select()}
            onBlur={(e) => {
              if (e.target.value.trim() !== team.name) onRename(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
              if (e.key === "Escape") {
                e.currentTarget.value = team.name;
                e.currentTarget.blur();
              }
            }}
          />
        ) : (
          team.name
        )}
      </div>
      <button
        className={`team-score${shown < 0 ? " negative" : ""}`}
        onClick={onClick}
        disabled={!onClick}
        type="button"
        title={onClick ? "Fix this score" : undefined}
      >
        {formatMoney(shown)}
      </button>
      {flash && (
        <span className={`delta ${flash.delta > 0 ? "plus" : "minus"}`} key={flash.id}>
          {flash.delta > 0 ? "+" : "−"}
          {formatMoney(Math.abs(flash.delta))}
        </span>
      )}
      {children}
    </div>
  );
}

export function ScorePopover({ store, team, onClose }: { store: Store; team: number; onClose: () => void }) {
  const [amount, setAmount] = useState("");
  const n = Number(amount);
  const adjust = (delta: number) => store.dispatch({ type: "adjustScore", team, delta });

  return (
    <div className="score-popover" onClick={(e) => e.stopPropagation()}>
      <div className="pop-row">
        {[-200, -100, 100, 200].map((d) => (
          <button key={d} className="btn small" onClick={() => adjust(d)} type="button">
            {d > 0 ? "+" : "−"}
            {Math.abs(d)}
          </button>
        ))}
      </div>
      <form
        className="pop-row"
        onSubmit={(e) => {
          e.preventDefault();
          if (Number.isFinite(n)) store.dispatch({ type: "adjustScore", team, delta: n - store.game.teams[team].score });
          onClose();
        }}
      >
        <input
          autoFocus
          className="input"
          inputMode="numeric"
          placeholder={`Set to… (${store.game.teams[team].score})`}
          value={amount}
          onChange={(e) => setAmount(e.target.value.replace(/[^\d-]/g, ""))}
        />
        <button className="btn small primary" type="submit" disabled={amount === "" || !Number.isFinite(n)}>
          Set
        </button>
        <button className="btn small ghost" type="button" onClick={onClose}>
          Done
        </button>
      </form>
    </div>
  );
}
