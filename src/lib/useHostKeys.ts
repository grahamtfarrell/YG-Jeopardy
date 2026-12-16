import { useEffect, useRef } from "react";
import type { Store } from "../state/store";
import { toggleFullscreen } from "./hooks";

/** Keyboard shortcuts for the host. Ignored while typing in a field. */
export function useHostKeys(store: Store, onHelp: () => void, enabled: boolean) {
  const ref = useRef(store);
  ref.current = store;
  const help = useRef(onHelp);
  help.current = onHelp;

  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      const { game, content, dispatch, undo } = ref.current;
      const target = e.target as HTMLElement | null;
      const typing =
        target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT");

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        if (typing) return;
        e.preventDefault();
        undo();
        return;
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;

      const digit = /^Digit([1-6])$/.exec(e.code);
      const team = digit ? Number(digit[1]) - 1 : -1;
      const clue = game.clue;
      const key = e.key.toLowerCase();

      const handled = (() => {
        if (key === "?") return help.current(), true;
        if (key === "f") return toggleFullscreen(), true;
        if (key === "m") return dispatch({ type: "toggleMute" }), true;

        if (game.stage === "round" && clue) {
          const dd = clue.dd;
          if (dd?.step === "splash") {
            if (key === "enter" || key === " ") return dispatch({ type: "ddContinue" }), true;
            if (key === "escape") return dispatch({ type: "ddBack" }), true;
            return false;
          }
          if (dd?.step === "team") {
            if (team >= 0 && team < game.teams.length) return dispatch({ type: "ddPickTeam", team }), true;
            if (key === "escape") return dispatch({ type: "ddBack" }), true;
            return false;
          }
          if (dd?.step === "wager") return false; // the wager box handles Enter
          if (team >= 0 && team < game.teams.length) {
            dispatch({ type: e.shiftKey ? "wrong" : "correct", team });
            return true;
          }
          if (key === " ") return dispatch({ type: "toggleReveal" }), true;
          if (key === "enter" || key === "n") return dispatch({ type: "closeClue" }), true;
          if (key === "escape") return dispatch(dd ? { type: "ddBack" } : { type: "cancelClue" }), true;
          if (key === "t" && content.timerSeconds > 0) {
            dispatch(clue.timerEndsAt ? { type: "stopTimer" } : { type: "startTimer", seconds: content.timerSeconds });
            return true;
          }
          return false;
        }

        if (game.stage === "final" && (game.final.step === "clue" || game.final.step === "judge")) {
          if (team >= 0 && team < game.teams.length) {
            dispatch({ type: "finalJudge", team, judgment: e.shiftKey ? "wrong" : "correct" });
            return true;
          }
          if (key === " ") return dispatch({ type: "finalToggleAnswer" }), true;
          if (key === "t" && content.finalTimerSeconds > 0) {
            dispatch({ type: "finalTimer", seconds: game.final.timerEndsAt ? 0 : content.finalTimerSeconds });
            return true;
          }
        }
        return false;
      })();

      if (handled) e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enabled]);
}

export const SHORTCUTS: [string, string][] = [
  ["1 – 6", "Team got it right"],
  ["Shift + 1 – 6", "Team got it wrong (press again to undo)"],
  ["Space", "Show / hide the answer"],
  ["Enter or N", "Close the clue (no one got it)"],
  ["Esc", "Put the clue back (opened by mistake)"],
  ["T", "Start / stop the timer"],
  ["⌘Z / Ctrl+Z", "Undo the last action"],
  ["M", "Mute / unmute"],
  ["F", "Fullscreen"],
  ["?", "Show this list"],
];
