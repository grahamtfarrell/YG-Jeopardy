import { formatMoney } from "../types";
import type { RoundBoard } from "../types";

type BoardProps = {
  board: RoundBoard;
  isCellUsed: (categoryIndex: number, clueIndex: number) => boolean;
  onOpenCell: (categoryIndex: number, clueIndex: number) => void;
};

export function Board({ board, isCellUsed, onOpenCell }: BoardProps) {
  return (
    <div className="board" role="grid" aria-label="Jeopardy board">
      {board.categories.map((category) => (
        <div className="category-cell" key={category.name} role="columnheader">
          {category.name}
        </div>
      ))}
      {board.categories[0].clues.map((_, clueIndex) =>
        board.categories.map((category, categoryIndex) => {
          const used = isCellUsed(categoryIndex, clueIndex);
          const clue = category.clues[clueIndex];
          return (
            <button
              key={`${categoryIndex}-${clueIndex}`}
              aria-label={
                used
                  ? `${category.name} ${formatMoney(clue.value)} played`
                  : `${category.name} ${formatMoney(clue.value)}`
              }
              className={`board-cell${used ? " used" : ""}`}
              disabled={used}
              onClick={() => onOpenCell(categoryIndex, clueIndex)}
              type="button"
            >
              {used ? "" : formatMoney(clue.value)}
            </button>
          );
        }),
      )}
    </div>
  );
}
