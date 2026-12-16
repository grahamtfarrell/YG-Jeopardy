import { useRef, useState } from "react";
import { blankRound, contentWarnings, imageSrc, normalizeContent, rowCount } from "../lib/content";
import type { Store } from "../state/store";
import type { Clue, GameContent } from "../types";

type Tab = number | "final";

/** Edit every clue in the browser. Saves as you type; Export makes a backup file. */
export function Editor({ store, onDone }: { store: Store; onDone: () => void }) {
  const { content, setContent } = store;
  const [tab, setTab] = useState<Tab>(0);
  const fileInput = useRef<HTMLInputElement>(null);
  const warnings = contentWarnings(content);

  const update = (fn: (draft: GameContent) => void) => {
    const draft = structuredClone(content);
    fn(draft);
    setContent(draft);
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(content, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${content.title.replace(/[^\w\s-]/g, "").trim() || "game"}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importJson = async (file: File) => {
    try {
      const parsed = normalizeContent(JSON.parse(await file.text()));
      if (window.confirm(`Replace all clues with "${parsed.title}" (${parsed.rounds.length} round(s))?`)) {
        setContent(parsed);
        setTab(0);
      }
    } catch {
      window.alert("That file isn't a game file this app can read.");
    }
  };

  const round = typeof tab === "number" ? content.rounds[tab] : null;

  return (
    <div className="editor">
      <header className="editor-bar">
        <div className="editor-title">
          <span className="badge">EDIT</span>
          <input
            className="input title-input"
            value={content.title}
            onChange={(e) => update((d) => void (d.title = e.target.value))}
            aria-label="Game title"
          />
        </div>
        <div className="editor-actions">
          <label className="inline-field" title="0 turns the timer off">
            Clue timer
            <input
              className="input tiny"
              inputMode="numeric"
              value={content.timerSeconds}
              onChange={(e) => update((d) => void (d.timerSeconds = Number(e.target.value.replace(/\D/g, "")) || 0))}
            />
            s
          </label>
          <label className="inline-field" title="0 turns the timer off">
            Final timer
            <input
              className="input tiny"
              inputMode="numeric"
              value={content.finalTimerSeconds}
              onChange={(e) =>
                update((d) => void (d.finalTimerSeconds = Number(e.target.value.replace(/\D/g, "")) || 0))
              }
            />
            s
          </label>
          <button className="btn" onClick={() => fileInput.current?.click()} type="button">
            Import…
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void importJson(f);
              e.target.value = "";
            }}
          />
          <button className="btn" onClick={exportJson} type="button" title="Download a backup you can import later">
            Export…
          </button>
          {store.contentEdited && (
            <button
              className="btn ghost"
              onClick={() => {
                if (window.confirm("Throw away edits made here and load the clues from src/data/game.json?")) {
                  store.resetContentToFile();
                  setTab(0);
                }
              }}
              type="button"
            >
              Load game.json
            </button>
          )}
          <button className="btn primary" onClick={onDone} type="button">
            Done ✓
          </button>
        </div>
      </header>

      <nav className="editor-tabs">
        {content.rounds.map((r, i) => (
          <button
            key={i}
            className={`tab${tab === i ? " active" : ""}`}
            onClick={() => setTab(i)}
            type="button"
          >
            {i + 1}. {r.name || `Round ${i + 1}`}
          </button>
        ))}
        <button
          className={`tab${tab === "final" ? " active" : ""}`}
          onClick={() => setTab("final")}
          type="button"
        >
          ★ Final
        </button>
        {content.rounds.length < 4 && (
          <button
            className="tab add"
            onClick={() => {
              const n = content.rounds.length;
              update((d) => void d.rounds.push(blankRound(n === 1 ? "Double Jeopardy" : `Round ${n + 1}`, 200 * (n + 1))));
              setTab(n);
            }}
            type="button"
          >
            + Round
          </button>
        )}
        <span className="tab-spacer" />
        {warnings.length > 0 ? (
          <span className="warnings" title={warnings.join("\n")}>
            ⚠ {warnings.join(" · ")}
          </span>
        ) : (
          <span className="all-good">✓ Every clue has an answer</span>
        )}
      </nav>

      <div className="editor-body">
        {round && typeof tab === "number" && (
          <RoundEditor key={tab} index={tab} content={content} update={update} onRemoved={() => setTab(0)} />
        )}
        {tab === "final" && <FinalEditor content={content} update={update} />}
      </div>
    </div>
  );
}

type Update = (fn: (draft: GameContent) => void) => void;

function RoundEditor({
  index,
  content,
  update,
  onRemoved,
}: {
  index: number;
  content: GameContent;
  update: Update;
  onRemoved: () => void;
}) {
  const round = content.rounds[index];
  const rows = rowCount(round);
  const [base, setBase] = useState(String(round.categories[0]?.clues[0]?.value ?? 200 * (index + 1)));
  const ddCount = round.categories.reduce((n, c) => n + c.clues.filter((q) => q.dailyDouble).length, 0);

  const editClue = (c: number, q: number, patch: Partial<Clue>) =>
    update((d) => {
      const clue = d.rounds[index].categories[c].clues[q];
      Object.assign(clue, patch);
      if (patch.dailyDouble === false) delete clue.dailyDouble;
      if (patch.image === "") delete clue.image;
    });

  return (
    <div className="round-editor">
      <div className="round-tools">
        <label className="inline-field">
          Round name
          <input
            className="input"
            value={round.name}
            onChange={(e) => update((d) => void (d.rounds[index].name = e.target.value))}
          />
        </label>
        <label className="inline-field">
          Top row $
          <input className="input tiny" inputMode="numeric" value={base} onChange={(e) => setBase(e.target.value.replace(/\D/g, ""))} />
          <button
            className="btn small"
            type="button"
            onClick={() =>
              update((d) =>
                d.rounds[index].categories.forEach((cat) =>
                  cat.clues.forEach((clue, q) => void (clue.value = (Number(base) || 100) * (q + 1))),
                ),
              )
            }
          >
            Set values
          </button>
        </label>
        <span className="tool-group">
          <button
            className="btn small"
            type="button"
            disabled={round.categories.length >= 8}
            onClick={() =>
              update((d) =>
                void d.rounds[index].categories.push({
                  name: `Category ${round.categories.length + 1}`,
                  clues: Array.from({ length: rows || 5 }, (_, q) => ({
                    value: (Number(base) || 200) * (q + 1),
                    clue: "",
                    answer: "",
                  })),
                }),
              )
            }
          >
            + Category
          </button>
          <button
            className="btn small"
            type="button"
            disabled={rows >= 7}
            onClick={() =>
              update((d) =>
                d.rounds[index].categories.forEach((cat) =>
                  void cat.clues.push({ value: (Number(base) || 200) * (cat.clues.length + 1), clue: "", answer: "" }),
                ),
              )
            }
          >
            + Row
          </button>
          <button
            className="btn small"
            type="button"
            disabled={rows <= 1}
            onClick={() => {
              if (!window.confirm("Remove the bottom row of clues?")) return;
              update((d) => d.rounds[index].categories.forEach((cat) => void cat.clues.pop()));
            }}
          >
            − Row
          </button>
        </span>
        <span className="tool-group">
          <span className="muted">Daily Doubles: {ddCount}</span>
          <button
            className="btn small"
            type="button"
            title="Hide Daily Doubles in random spots (never the top row)"
            onClick={() =>
              update((d) => {
                const cats = d.rounds[index].categories;
                const spots: [number, number][] = [];
                cats.forEach((cat, c) =>
                  cat.clues.forEach((clue, q) => {
                    delete clue.dailyDouble;
                    if (q > 0) spots.push([c, q]);
                  }),
                );
                const want = Math.min(index === 0 ? 1 : 2, spots.length);
                const usedCols = new Set<number>();
                for (let i = 0; i < 200 && usedCols.size < want; i++) {
                  const [c, q] = spots[Math.floor(Math.random() * spots.length)];
                  if (usedCols.has(c)) continue;
                  usedCols.add(c);
                  cats[c].clues[q].dailyDouble = true;
                }
              })
            }
          >
            🎲 Shuffle
          </button>
        </span>
        {content.rounds.length > 1 && (
          <button
            className="btn small ghost danger"
            type="button"
            onClick={() => {
              if (!window.confirm(`Delete "${round.name}" and all its clues?`)) return;
              update((d) => void d.rounds.splice(index, 1));
              onRemoved();
            }}
          >
            Delete round
          </button>
        )}
      </div>

      <div className="category-columns" style={{ gridTemplateColumns: `repeat(${round.categories.length}, minmax(230px, 1fr))` }}>
        {round.categories.map((cat, c) => (
          <div className="category-col" key={c}>
            <div className="category-col-head">
              <input
                className="input cat-input"
                value={cat.name}
                placeholder="Category name"
                onChange={(e) => update((d) => void (d.rounds[index].categories[c].name = e.target.value))}
              />
              <div className="col-tools">
                <button
                  className="btn icon ghost"
                  type="button"
                  disabled={c === 0}
                  title="Move left"
                  onClick={() =>
                    update((d) => {
                      const cs = d.rounds[index].categories;
                      [cs[c - 1], cs[c]] = [cs[c], cs[c - 1]];
                    })
                  }
                >
                  ←
                </button>
                <button
                  className="btn icon ghost"
                  type="button"
                  disabled={c === round.categories.length - 1}
                  title="Move right"
                  onClick={() =>
                    update((d) => {
                      const cs = d.rounds[index].categories;
                      [cs[c + 1], cs[c]] = [cs[c], cs[c + 1]];
                    })
                  }
                >
                  →
                </button>
                <button
                  className="btn icon ghost danger"
                  type="button"
                  disabled={round.categories.length <= 1}
                  title="Delete category"
                  onClick={() => {
                    if (!window.confirm(`Delete the "${cat.name}" category?`)) return;
                    update((d) => void d.rounds[index].categories.splice(c, 1));
                  }}
                >
                  ×
                </button>
              </div>
            </div>
            {cat.clues.map((clue, q) => (
              <ClueCard key={q} clue={clue} onChange={(patch) => editClue(c, q, patch)} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function ClueCard({ clue, onChange }: { clue: Clue; onChange: (patch: Partial<Clue>) => void }) {
  const [showImage, setShowImage] = useState(Boolean(clue.image));
  const missing = !clue.clue.trim() && !clue.image ? " missing" : !clue.answer.trim() ? " no-answer" : "";

  return (
    <div className={`clue-card${clue.dailyDouble ? " is-dd" : ""}${missing}`}>
      <div className="clue-card-top">
        <span className="dollar">$</span>
        <input
          className="input value-input"
          inputMode="numeric"
          value={clue.value}
          onChange={(e) => onChange({ value: Number(e.target.value.replace(/\D/g, "")) || 0 })}
          aria-label="Value"
        />
        <label className="dd-toggle" title="Daily Double">
          <input
            type="checkbox"
            checked={Boolean(clue.dailyDouble)}
            onChange={(e) => onChange({ dailyDouble: e.target.checked })}
          />
          ★ DD
        </label>
        <button
          className={`btn icon ghost${clue.image ? " has" : ""}`}
          type="button"
          title="Add a picture"
          onClick={() => setShowImage(!showImage)}
        >
          🖼
        </button>
      </div>
      <textarea
        className="input clue-input"
        rows={3}
        placeholder="Clue (what's shown on the TV)"
        value={clue.clue}
        onChange={(e) => onChange({ clue: e.target.value })}
      />
      <input
        className="input answer-input"
        placeholder="Answer (only the host sees this)"
        value={clue.answer}
        onChange={(e) => onChange({ answer: e.target.value })}
      />
      {showImage && <ImageField value={clue.image ?? ""} onChange={(image) => onChange({ image })} />}
    </div>
  );
}

function ImageField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="image-field">
      <div className="image-row">
        <input
          className="input"
          placeholder="Picture URL, or choose a file →"
          value={value.startsWith("data:") ? "(picture from your computer)" : value}
          onChange={(e) => onChange(e.target.value)}
          readOnly={value.startsWith("data:")}
        />
        <button className="btn small" type="button" onClick={() => input.current?.click()}>
          File…
        </button>
        {value && (
          <button className="btn small ghost" type="button" onClick={() => onChange("")}>
            Clear
          </button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (f) onChange(await shrinkImage(f));
          e.target.value = "";
        }}
      />
      {value && <img className="image-preview" src={imageSrc(value)} alt="" />}
    </div>
  );
}

/** Pictures are stored in the browser, so shrink them to keep storage small. */
async function shrinkImage(file: File, max = 1280): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function FinalEditor({ content, update }: { content: GameContent; update: Update }) {
  const final = content.final;
  if (!final) {
    return (
      <div className="final-editor empty">
        <p>No final round. The game ends after the last board.</p>
        <button
          className="btn primary"
          type="button"
          onClick={() => update((d) => void (d.final = { category: "", clue: "", answer: "" }))}
        >
          Add a final round
        </button>
      </div>
    );
  }
  const set = (patch: Partial<typeof final>) =>
    update((d) => {
      Object.assign(d.final!, patch);
      if (patch.image === "") delete d.final!.image;
    });
  return (
    <div className="final-editor">
      <label className="field">
        <span>Category (shown before teams wager)</span>
        <input className="input" value={final.category} onChange={(e) => set({ category: e.target.value })} />
      </label>
      <label className="field">
        <span>Clue</span>
        <textarea className="input" rows={4} value={final.clue} onChange={(e) => set({ clue: e.target.value })} />
      </label>
      <label className="field">
        <span>Answer (only the host sees this until revealed)</span>
        <input className="input" value={final.answer} onChange={(e) => set({ answer: e.target.value })} />
      </label>
      <div className="field">
        <span>Picture (optional)</span>
        <ImageField value={final.image ?? ""} onChange={(image) => set({ image })} />
      </div>
      <button
        className="btn ghost danger"
        type="button"
        onClick={() => window.confirm("Remove the final round?") && update((d) => void (d.final = null))}
      >
        Remove final round
      </button>
    </div>
  );
}
