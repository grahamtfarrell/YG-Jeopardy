import { formatMoney } from "../types";
import type { Team } from "../types";

type ScoreboardProps = {
  teams: Team[];
  onRename: (index: number, name: string) => void;
};

export function Scoreboard({ teams, onRename }: ScoreboardProps) {
  return (
    <div className="scoreboard">
      {teams.map((team, index) => (
        <article className="team-card" data-team={index} key={index}>
          <input
            className="team-name-input"
            aria-label={`Rename ${team.name}`}
            defaultValue={team.name}
            key={team.name}
            onBlur={(event) => onRename(index, event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.currentTarget.blur();
              }
            }}
          />
          <p className={`team-score${team.score < 0 ? " negative" : ""}`}>
            {formatMoney(team.score)}
          </p>
        </article>
      ))}
    </div>
  );
}
