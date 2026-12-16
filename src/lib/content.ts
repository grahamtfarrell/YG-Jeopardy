import fileGame from "../data/game.json";
import type { Clue, GameContent, Round } from "../types";

export function formatMoney(amount: number): string {
  const abs = Math.abs(amount).toLocaleString("en-US");
  return amount < 0 ? `-$${abs}` : `$${abs}`;
}

/** Accepts this app's format *and* the older v1 format (jeopardy / doubleJeopardy / question). */
export function normalizeContent(raw: unknown): GameContent {
  const data = (raw ?? {}) as Record<string, any>;

  const toClue = (q: any, fallbackValue: number): Clue => ({
    value: Number(q?.value) || fallbackValue,
    clue: String(q?.clue ?? q?.question ?? ""),
    answer: String(q?.answer ?? ""),
    ...(q?.dailyDouble ? { dailyDouble: true } : {}),
    ...(q?.image ? { image: String(q.image) } : {}),
  });

  const toRound = (r: any, name: string, base: number): Round => ({
    name: String(r?.name ?? name),
    categories: (Array.isArray(r?.categories) ? r.categories : []).map((c: any) => ({
      name: String(c?.name ?? ""),
      clues: (Array.isArray(c?.clues) ? c.clues : []).map((q: any, i: number) =>
        toClue(q, base * (i + 1)),
      ),
    })),
  });

  let rounds: Round[];
  if (Array.isArray(data.rounds)) {
    rounds = data.rounds.map((r: any, i: number) => toRound(r, `Round ${i + 1}`, 200 * (i + 1)));
  } else {
    rounds = [];
    if (data.jeopardy) rounds.push(toRound(data.jeopardy, "Jeopardy", 200));
    if (data.doubleJeopardy) rounds.push(toRound(data.doubleJeopardy, "Double Jeopardy", 400));
  }

  const f = data.final ?? data.finalJeopardy;
  const final = f
    ? {
        category: String(f.category ?? ""),
        clue: String(f.clue ?? f.question ?? ""),
        answer: String(f.answer ?? ""),
        ...(f.image ? { image: String(f.image) } : {}),
      }
    : null;

  return {
    title: String(data.title ?? "Youth Group Jeopardy"),
    timerSeconds: Number.isFinite(Number(data.timerSeconds)) ? Number(data.timerSeconds) : 10,
    finalTimerSeconds: Number.isFinite(Number(data.finalTimerSeconds))
      ? Number(data.finalTimerSeconds)
      : 30,
    rounds: rounds.length ? rounds : [blankRound("Jeopardy", 200)],
    final,
  };
}

// Pictures in src/data/images/ are built into the game, so game.json can say
// "image": "images/elf.jpg" and it still works offline from a single file.
const BUNDLED_IMAGES = import.meta.glob("../data/images/*", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

/** Turns an image reference from game.json (or a URL / pasted picture) into something <img> can show. */
export function imageSrc(image: string | undefined): string | undefined {
  if (!image) return undefined;
  const bundled = BUNDLED_IMAGES[`../data/${image.replace(/^\.?\//, "")}`];
  return bundled ?? image;
}

export const FILE_CONTENT: GameContent = normalizeContent(fileGame);
export const FILE_HASH = hash(JSON.stringify(FILE_CONTENT));

function hash(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

export function blankRound(name: string, base: number, cols = 6, rows = 5): Round {
  return {
    name,
    categories: Array.from({ length: cols }, (_, c) => ({
      name: `Category ${c + 1}`,
      clues: Array.from({ length: rows }, (_, q) => ({ value: base * (q + 1), clue: "", answer: "" })),
    })),
  };
}

export function rowCount(round: Round | undefined): number {
  return Math.max(0, ...(round?.categories.map((c) => c.clues.length) ?? [0]));
}

export function roundMaxValue(round: Round | undefined): number {
  return Math.max(0, ...(round?.categories.flatMap((c) => c.clues.map((q) => q.value)) ?? [0]));
}

export function cellCount(round: Round | undefined): number {
  return round?.categories.reduce((n, c) => n + c.clues.length, 0) ?? 0;
}

/** Problems worth flagging in the editor before game night. */
export function contentWarnings(content: GameContent): string[] {
  const out: string[] = [];
  content.rounds.forEach((round, r) => {
    let empty = 0;
    let noAnswer = 0;
    round.categories.forEach((cat) =>
      cat.clues.forEach((q) => {
        if ((!q.clue.trim() && !q.image) || /^placeholder/i.test(q.clue)) empty++;
        else if (!q.answer.trim()) noAnswer++;
      }),
    );
    const label = round.name || `Round ${r + 1}`;
    if (empty) out.push(`${label}: ${empty} clue${empty > 1 ? "s" : ""} still empty or placeholder`);
    if (noAnswer) out.push(`${label}: ${noAnswer} clue${noAnswer > 1 ? "s" : ""} missing an answer`);
  });
  if (content.final && (!content.final.clue.trim() || !content.final.answer.trim())) {
    out.push("Final round: clue or answer is empty");
  }
  return out;
}

/** Clue text size that fills the TV without overflowing. */
export function clueFontSize(text: string, hasImage: boolean): string {
  const len = text.length;
  let size = len < 40 ? 8 : len < 80 ? 7 : len < 130 ? 6 : len < 190 ? 5.2 : len < 260 ? 4.5 : 3.8;
  if (hasImage) size *= 0.72;
  return `${size}vmin`;
}
