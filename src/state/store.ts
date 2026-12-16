import { useCallback, useEffect, useRef, useState } from "react";
import { FILE_CONTENT, FILE_HASH, normalizeContent } from "../lib/content";
import type { GameContent, GameState } from "../types";
import { type Action, initialGame, reduce, repairGame } from "./game";

// Everything lives in localStorage, so the TV window and the host window
// (same browser, same computer) stay in sync through `storage` events.
const GAME_KEY = "ygj:v2:game";
const CONTENT_KEY = "ygj:v2:content";
const UNDO_LIMIT = 80;

type StoredContent = { content: GameContent; fileHash: string; edited: boolean };

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full (usually from a huge pasted image). The game still runs in this window.
  }
}

function loadContent(): StoredContent {
  const stored = read<StoredContent>(CONTENT_KEY);
  // Use what was edited in the app; otherwise always follow src/data/game.json.
  if (stored?.content && (stored.edited || stored.fileHash === FILE_HASH)) {
    return { ...stored, content: normalizeContent(stored.content) };
  }
  return { content: FILE_CONTENT, fileHash: FILE_HASH, edited: false };
}

export function useStore() {
  const [contentBox, setContentBox] = useState<StoredContent>(loadContent);
  const [game, setGame] = useState<GameState>(() => repairGame(read(GAME_KEY)));
  const [undoCount, setUndoCount] = useState(0);

  const gameRef = useRef(game);
  const contentRef = useRef(contentBox.content);
  const history = useRef<GameState[]>([]);
  gameRef.current = game;
  contentRef.current = contentBox.content;

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === GAME_KEY) setGame(repairGame(read(GAME_KEY)));
      if (event.key === CONTENT_KEY) setContentBox(loadContent());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const commit = useCallback((next: GameState) => {
    gameRef.current = next;
    setGame(next);
    write(GAME_KEY, next);
  }, []);

  const dispatch = useCallback(
    (action: Action) => {
      const prev = gameRef.current;
      const next = reduce(prev, action, contentRef.current);
      if (next === prev) return;
      if (action.type !== "toggleMute" && action.type !== "startTimer" && action.type !== "stopTimer") {
        history.current = [...history.current.slice(-UNDO_LIMIT + 1), prev];
        setUndoCount(history.current.length);
      }
      commit(next);
    },
    [commit],
  );

  const undo = useCallback(() => {
    const prev = history.current.pop();
    setUndoCount(history.current.length);
    if (!prev) return;
    // Bump the effect id so other screens don't replay an old sound.
    commit({ ...prev, muted: gameRef.current.muted, fx: { kind: "none", id: gameRef.current.fx.id + 1 } });
  }, [commit]);

  const setContent = useCallback((content: GameContent) => {
    const box = { content, fileHash: FILE_HASH, edited: true };
    contentRef.current = content;
    setContentBox(box);
    write(CONTENT_KEY, box);
  }, []);

  const resetContentToFile = useCallback(() => {
    const box = { content: FILE_CONTENT, fileHash: FILE_HASH, edited: false };
    contentRef.current = FILE_CONTENT;
    setContentBox(box);
    write(CONTENT_KEY, box);
  }, []);

  /** Keep this browser's edits and stop asking about the newer game.json. */
  const keepEdits = useCallback(() => {
    const box = { content: contentRef.current, fileHash: FILE_HASH, edited: true };
    setContentBox(box);
    write(CONTENT_KEY, box);
  }, []);

  const hardReset = useCallback(() => {
    history.current = [];
    setUndoCount(0);
    commit({ ...initialGame(), fx: { kind: "none", id: gameRef.current.fx.id + 1 } });
  }, [commit]);

  return {
    content: contentBox.content,
    contentEdited: contentBox.edited,
    /** game.json changed after this browser's clues were edited (e.g. new pictures were added). */
    fileUpdated: contentBox.edited && contentBox.fileHash !== FILE_HASH,
    keepEdits,
    game,
    dispatch,
    undo,
    canUndo: undoCount > 0,
    setContent,
    resetContentToFile,
    hardReset,
  };
}

export type Store = ReturnType<typeof useStore>;
