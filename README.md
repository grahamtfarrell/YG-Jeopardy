# Youth Group Jeopardy

A fullscreen Jeopardy board for screen-sharing to a TV. Click cells as students call them, mark answers right or wrong on the same page, and keep four team scores on the board.

## Run it

```bash
npm install
npm run dev
```

Open the local URL, click **Fullscreen**, and share that tab to the TV.

## How to play

1. Rename the four teams by clicking their names on the scoreboard.
2. A student calls a cell (for example, “Category 3 for 400”). Click that box.
3. The first hand up is the team you mark **Correct** or **Wrong**.
   - **Correct** adds the money and returns to the board.
   - **Wrong** subtracts the money and locks that team out of this clue so another team can try.
   - **No one** closes the clue if nobody gets it.
   - **Show answer** is off until you want it on the TV.
4. Daily Doubles: pick the team that called the cell, type their wager, then judge only that team.
5. Use **Double Jeopardy** and **Final Jeopardy** when you are ready. Final Jeopardy wagers are masked on screen. After you lock them, show the clue and mark each team right or wrong.

Scores and used cells are saved in the browser. **Reset** starts a fresh game.

## Replace the placeholder clues

Edit [`src/data/game.json`](src/data/game.json). Keep **6 categories** and **5 clues** in each round so the grid stays the same.

- Jeopardy values: `$200, $400, $600, $800, $1000`
- Double Jeopardy values: `$400, $800, $1200, $1600, $2000`
- Set `"dailyDouble": true` on any clue (round 1 currently has Daily Doubles on Movies $200 and Finish the Lyrics $600)

Each clue looks like:

```json
{
  "value": 200,
  "question": "Your clue text",
  "answer": "What is ...?",
  "dailyDouble": false
}
```

After you change the file, the dev server reloads on its own.
