# Youth Group Jeopardy

A Jeopardy-style quiz board for youth group nights. Put it on the TV, run it from your laptop.

## Play it (no setup)

1. Run `npm run build` once (or grab `dist/index.html` from whoever built it).
2. Double-click **`dist/index.html`**. It opens in your browser and works offline. Chrome works best.

For development, `npm install` then `npm run dev`.

## Two ways to run a game

**One screen (simplest).** Mirror your laptop to the TV. The board fills the screen and a slim
control bar sits along the bottom. Answers never show until you press **Show answer**.

**Two screens (recommended).** Click **🖥 Host screen** in the control bar. That window becomes
the TV screen (drag it to the TV, double-click for fullscreen), and a private **host window**
opens on your laptop with the answer to every clue, the Daily Double spots, and the wagers. Both
windows stay in sync on their own.

## Running a clue

| Key | What it does |
| --- | --- |
| `1`–`6` | That team got it right (adds the money, back to the board) |
| `Shift` + `1`–`6` | That team got it wrong (subtracts, locks them out; press again to undo) |
| `Space` | Show / hide the answer |
| `Enter` or `N` | Close the clue (nobody got it) |
| `Esc` | Put the clue back (opened by mistake) |
| `T` | Start the countdown timer |
| `⌘Z` / `Ctrl+Z` | Undo anything |
| `M` / `F` / `?` | Mute / fullscreen / cheat sheet |

Team numbers go left to right on the scoreboard. Click any score to fix it by hand.

- **Daily Doubles:** pick the team, type their wager (or **All in**), then judge only that team.
- **Final round:** teams at $0 or less automatically wager $0. Type each team's wager on the host
  screen (it stays hidden from the TV), show the clue, run the timer, then judge each team. Each
  result appears on the TV as you mark it.
- **Winner:** confetti and final standings. **New game** keeps the team names.

## Editing clues

Click **✎ Edit clues**. Everything saves in the browser as you type.

- 1–4 rounds, any number of categories (up to 8) and rows (up to 7), plus an optional Final.
- **Set values** fills a round's dollar amounts from the top-row value.
- **🎲 Shuffle** hides Daily Doubles in random spots (1 in round one, 2 after that; never the top row).
- **🖼** adds a picture to a clue (a link, or a file from your computer).
- The editor warns you about empty, placeholder, or answerless clues.
- **Export…** saves the game to a `.json` file, and **Import…** loads one (the old v1 format works too).

The starting clues come from [`src/data/game.json`](src/data/game.json). If you change that file
and haven't edited in the app, the game picks up the change on its own. If you have edited in the
app, use **Load game.json** in the editor to switch back to the file.

## Clue file format

```json
{
  "title": "Youth Group Jeopardy",
  "timerSeconds": 10,
  "finalTimerSeconds": 30,
  "rounds": [
    {
      "name": "Jeopardy",
      "categories": [
        {
          "name": "Bible",
          "clues": [
            { "value": 200, "clue": "Shown on the TV", "answer": "What is ...?" },
            { "value": 400, "clue": "...", "answer": "...", "dailyDouble": true }
          ]
        }
      ]
    }
  ],
  "final": { "category": "Books of the Bible", "clue": "...", "answer": "..." }
}
```
