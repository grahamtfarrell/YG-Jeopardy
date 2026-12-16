import { useEffect, useState } from "react";
import { Display } from "./components/Display";
import { Editor } from "./components/Editor";
import { HostConsole } from "./components/HostConsole";
import { HostControls } from "./components/HostControls";
import { toggleFullscreen } from "./lib/hooks";
import { unlockAudio } from "./lib/sound";
import { SHORTCUTS, useHostKeys } from "./lib/useHostKeys";
import { type Store, useStore } from "./state/store";

type View = "solo" | "tv" | "host";

function readView(): View {
  const h = window.location.hash.replace("#", "");
  return h === "tv" || h === "host" ? h : "solo";
}

/** Back to the normal single-screen view (board + control bar). */
function exitToSingleScreen() {
  history.replaceState(null, "", window.location.pathname + window.location.search);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

function openWindow(view: "tv" | "host") {
  const url = `${window.location.href.split("#")[0]}#${view}`;
  return window.open(url, `ygj-${view}`, view === "tv" ? "popup,width=1280,height=760" : undefined);
}

export default function App() {
  const store = useStore();
  const [view, setView] = useState<View>(readView);
  const [editing, setEditing] = useState(false);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    const onHash = () => setView(readView());
    const unlock = () => unlockAudio();
    window.addEventListener("hashchange", onHash);
    window.addEventListener("pointerdown", unlock);
    return () => {
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("pointerdown", unlock);
    };
  }, []);

  useEffect(() => {
    document.title = view === "host" ? `Host · ${store.content.title}` : store.content.title;
  }, [view, store.content.title]);

  useHostKeys(store, () => setHelp((h) => !h), view !== "tv" && !editing);

  if (view === "tv") return <TvView store={store} />;

  const banner = store.fileUpdated && <UpdateBanner store={store} />;
  if (editing)
    return (
      <>
        {banner}
        <Editor store={store} onDone={() => setEditing(false)} />
      </>
    );

  const helpOverlay = (
    <>
      {banner}
      {help && <Help onClose={() => setHelp(false)} />}
    </>
  );

  if (view === "host") {
    return (
      <>
        <HostConsole
          store={store}
          onEdit={() => setEditing(true)}
          onHelp={() => setHelp(true)}
          onOpenTv={() => openWindow("tv")}
          onExit={exitToSingleScreen}
        />
        {helpOverlay}
      </>
    );
  }

  return (
    <div className="solo">
      <Display store={store} interactive sound editableScores />
      <div className="dock">
        <HostControls store={store} isPrivate={false} onEdit={() => setEditing(true)} onHelp={() => setHelp(true)} />
        <button
          className="btn ghost two-screens"
          type="button"
          title="Open a private host window with the answers. This window becomes the TV screen."
          onClick={() => {
            if (openWindow("host")) window.location.hash = "tv";
          }}
        >
          🖥 Host screen
        </button>
      </div>
      {helpOverlay}
    </div>
  );
}

function TvView({ store }: { store: Store }) {
  const [hint, setHint] = useState(true);
  useEffect(() => {
    const t = window.setTimeout(() => setHint(false), 9000);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.fullscreenElement) exitToSingleScreen();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, []);
  return (
    <div className="tv" onDoubleClick={toggleFullscreen} onClick={() => setHint(false)}>
      <Display store={store} interactive={false} sound editableScores={false} />
      <button
        className="btn tv-exit"
        type="button"
        onClick={exitToSingleScreen}
        onDoubleClick={(e) => e.stopPropagation()}
        title="Leave TV mode and go back to the normal one-screen view (Esc)"
      >
        ✕ Exit TV mode
      </button>
      {hint && (
        <div className="tv-hint">
          This is the TV screen. Drag it to the TV, then <strong>double-click</strong> for fullscreen (that also turns
          on sound). To leave TV mode, press Esc or use the button in the top-right corner.
        </div>
      )}
    </div>
  );
}

function UpdateBanner({ store }: { store: Store }) {
  return (
    <div className="update-banner" role="alert">
      <span>
        <strong>New clues are available</strong> (for example, the movie pictures). This browser is still showing an
        older copy you edited.
      </span>
      <button className="btn primary" type="button" onClick={store.resetContentToFile}>
        Load new clues
      </button>
      <button className="btn ghost" type="button" onClick={store.keepEdits}>
        Keep my edits
      </button>
    </div>
  );
}

function Help({ onClose }: { onClose: () => void }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Host cheat sheet</h2>
        <table className="shortcuts">
          <tbody>
            {SHORTCUTS.map(([k, d]) => (
              <tr key={k}>
                <td>
                  <kbd>{k}</kbd>
                </td>
                <td>{d}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <ul className="tips">
          <li>Team numbers follow the scoreboard, left to right.</li>
          <li>A wrong answer subtracts the clue's value and lets the other teams try.</li>
          <li>Made a mistake? Undo walks back any step, or click a score to fix it.</li>
          <li>
            <strong>Host screen</strong> opens a private window with the answers, and this window becomes the TV.
            <strong> Exit host screen</strong> (top right of the host window) brings back the normal one-screen view.
          </li>
        </ul>
        <button className="btn primary" onClick={onClose} type="button">
          Got it
        </button>
      </div>
    </div>
  );
}
