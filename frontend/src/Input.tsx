import { AnalysisProgress } from "./ReviewTools";
import { useRef, useState } from "react";
import {
  ArrowRight,
  ShieldCheck,
  Eye,
  PenLine,
  Scissors,
  FileText,
  ScanText,
  MessageSquareText,
  ListChecks,
  LoaderCircle,
} from "lucide-react";
import { mask } from "./privacy";
export const samples = [
  [
    "Restaurant",
    "Build a restaurant website with a menu and table reservations. We provide images. No delivery at launch.",
  ],
  [
    "College event",
    "Create a college event platform with registration and a schedule. Students must sign in. Launch by 15 February.",
  ],
  [
    "Mobile application",
    "Develop a mobile app for tracking runs with weekly reports. Android only. Maybe add coaching later.",
  ],
  [
    "AI chatbot",
    "Build a support chatbot for visitors with answers from our FAQ. We supply the text. No account required.",
  ],
  [
    "Inventory",
    "Create an inventory dashboard with low stock alerts. We need CSV exports. Budget $500.",
  ],
  [
    "Portfolio",
    "Design a simple freelance portfolio with a contact form. I will provide photos.",
  ],
  [
    "Healthcare",
    "Develop a clinic appointment booking system. Staff approve requests. No online payments.",
  ],
  ["Conflicting requirements", "No login required. All visitors must sign in."],

  [
    "Salon website",
    "Build a modern one-page website for my salon with online booking ASAP. I'll send the photos. No online payments at launch. Maybe add reminders later.",
  ],
  [
    "Event photography",
    "Photograph our community festival on 8 March. Deliver 30 edited images by 15 March. We provide the shot list. No video. Budget ₹25,000. Maybe include portraits.",
  ],
  [
    "E-commerce application",
    "Create a mobile store with checkout. We supply product images. No login required. All visitors must sign in. Launch by 14 July.",
  ],
];
export type Mode =
  | "Manual review"
  | "AI-assisted review"
  | "Limited rule-based review — not AI analysis";
export const local: Mode = "Limited rule-based review — not AI analysis";
export const manual: Mode = "Manual review";
export const ai: Mode = "AI-assisted review";
export function Input({
  text,
  update,
  start,
  back,
  busy,
  slow,
  cancel,
  error,
  configured,
  modelName,
  secondaryProvider,
  allowFallback,
  onToggleFallback,
  defaultMasking = true,
  offline,
}: {
  text: string;
  update: (v: string) => void;
  start: (m: Mode, p: ReturnType<typeof mask>) => void;
  back?: () => void;
  busy: boolean;
  slow: boolean;
  cancel: () => void;
  error: string;
  configured?: boolean;
  modelName?: string;
  secondaryProvider?: string;
  allowFallback?: boolean;
  onToggleFallback?: (v: boolean) => void;
  defaultMasking?: boolean;
  offline: boolean;
}) {
  const [enable, toggle] = useState(defaultMasking),
    [ranges, set] = useState<{ start: number; end: number }[]>([]),
    [warn, say] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  const plan = mask(text, enable, ranges);
  function run(mode: Mode) {
    if (
      !text.trim() ||
      text.length > 12000 ||
      (mode === ai && plan.text.length > 12000)
    ) {
      say(
        !text.trim()
          ? "Paste a project request first."
          : "Shorten the request to 12,000 characters or fewer.",
      );
      box.current?.focus();
      return;
    }
    say("");
    start(mode, plan);
  }
  function edit(value: string) {
    set([]);
    say(
      ranges.length
        ? "Text changed. Reapply your custom masks before sending."
        : "",
    );
    update(value);
  }
  return (
    <main className="entry">
      <div className="intro">
        <div className="eyebrow">NEW PROJECT</div>
        <h1>Turn a client request into a project brief</h1>
        <p>
          Paste their words to separate agreed work from decisions you still
          need to make.
        </p>
      </div>
      <div className="paper">
        <div className="compose">
          <div className="row justify-between">
            <div className="row">
              <label className="strong" htmlFor="request">
                <FileText />
                Client request
              </label>
              {!offline && configured === true && (
                <span className="aiLivePill" role="status">
                  <span className="liveDot" aria-hidden="true" />
                  {secondaryProvider ? "Gemini + Groq ready" : "Gemini ready"}
                  {modelName && modelName !== "custom" ? ` · ${modelName}` : ""}
                </span>
              )}
              {(offline || configured === false) && (
                <span className="aiLocalPill">Local mode</span>
              )}
            </div>
            <span className={text.length > 12000 ? "error" : ""}>
              {text.length.toLocaleString("en-US")} / 12,000
            </span>
          </div>
          <textarea
            ref={box}
            id="request"
            value={text}
            rows={4}
            placeholder="Paste an email, a message or your project notes here…"
            onChange={(e) => edit(e.target.value)}
          />
          <div className="row examples">
            <button
              onClick={async () => {
                try {
                  edit(await navigator.clipboard.readText());
                } catch {
                  say("Use Ctrl+V or paste directly into the request.");
                  box.current?.focus();
                }
              }}
            >
              Paste
            </button>
            {[
              ["Salon", "Salon website"],
              ["E-commerce", "E-commerce application"],
              ["Conflict", "Conflicting requirements"],
            ].map(([chip, target]) => {
              const found = samples.find(([n]) => n === target);
              return found ? (
                <button
                  key={chip}
                  className="sampleChip"
                  onClick={() => edit(found[1])}
                >
                  {chip}
                </button>
              ) : null;
            })}
            <select
              aria-label="Sample projects"
              value=""
              onChange={(e) => edit(e.target.value)}
            >
              <option value="" disabled>
                Try a sample project
              </option>
              {samples.map(([name, value]) => (
                <option key={name} value={value}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          <div className="privacy">
            <div className="row">
              <ShieldCheck />
              <strong>Privacy masking</strong>
              <span className={"maskPill" + (plan.count > 0 ? " active" : "")}>
                {plan.count} masked
              </span>
              <span className="grow" />
              <button
                onClick={() => {
                  const b = box.current!;
                  if (b.selectionEnd <= b.selectionStart) {
                    say("Highlight a name or phrase in the request first.");
                    return;
                  }
                  set([
                    ...ranges,
                    { start: b.selectionStart, end: b.selectionEnd },
                  ]);
                  say("");
                }}
              >
                <Scissors />
                Mask selection
              </button>
              {!!ranges.length && (
                <button onClick={() => set([])}>Reset</button>
              )}
              <label className="switch">
                <input
                  type="checkbox"
                  checked={enable}
                  onChange={() => toggle(!enable)}
                />
                Automatic
              </label>
            </div>
            <div className="row justify-between privacyFoot">
              <details>
                <summary>
                  <Eye />
                  {offline
                    ? "Preview masked text"
                    : "Preview what will be sent"}
                </summary>
                <p className="sourceText">
                  {plan.text || "Your preview will appear here."}
                </p>
              </details>
              {offline ? (
                <span className="privacyHint">
                  Runs in this browser only. Nothing is sent to AI.
                </span>
              ) : (
                <details className="privacyMore">
                  <summary>
                    Masked text goes to Gemini (free tier; use fictional text)
                  </summary>
                  <p>
                    Masked text is sent to Google's Gemini API. On the free tier
                    Google may use it to improve products and people may review
                    it. Masking is not anonymisation. Use fictional text in this
                    demo; for confidential requests use Review manually, which
                    stays in your browser. Gemini is for users aged 18 and over.
                  </p>
                </details>
              )}
            </div>
            {!enable && (
              <p className="warn">
                Automatic masking is off. Unmasked details will be sent if you
                use AI.
              </p>
            )}
          </div>
          {warn && (
            <p className="warn" role="alert">
              {warn}
            </p>
          )}
          {error && (
            <p className="warn" role="alert">
              {error} Your work is still here.
            </p>
          )}
          {!offline && secondaryProvider && onToggleFallback && (
            <label className="switch fallbackOpt">
              <input
                type="checkbox"
                disabled={!enable}
                checked={enable && Boolean(allowFallback)}
                onChange={(e) => onToggleFallback(e.target.checked)}
              />
              Allow masked fallback to {secondaryProvider} only if Gemini fails
              {!enable && " (requires automatic masking)"}
            </label>
          )}
          {!busy && !error && (offline || configured === false) && (
            <p className="note">
              AI{" "}
              {offline
                ? "is unavailable on this static site"
                : "is not configured on this server"}
              . Limited review uses local rules and keeps your request in this
              browser.
            </p>
          )}
          {busy && (
            <div role="status">
              <p className="row">
                <LoaderCircle className="animate-spin" />
                {slow
                  ? "The free server may be waking up. This can take about a minute."
                  : "Checking the request with Gemini…"}
              </p>
              <AnalysisProgress />
              <div className="skeletonBox" aria-hidden="true">
                <div className="skeletonRow" />
                <div className="skeletonRow short" />
                <div className="skeletonRow" />
              </div>
            </div>
          )}
          <div className="row buttons">
            {!busy && !offline && (
              <button
                className={configured !== false ? "primary" : ""}
                onClick={() => run(ai)}
              >
                {error ? "Retry" : "Analyse"}
                <ArrowRight />
              </button>
            )}
            {!busy && (
              <button
                className={offline || configured === false ? "primary" : ""}
                onClick={() => run(local)}
              >
                <ScanText />
                {offline ? "Analyse with local rules" : "Limited review"}
              </button>
            )}
            <button onClick={() => run(manual)}>
              <PenLine />
              {error || busy ? "Continue manually" : "Review manually"}
            </button>
            {busy ? (
              <button onClick={cancel}>Cancel</button>
            ) : (
              back && <button onClick={back}>Back to review</button>
            )}
          </div>
        </div>
        <aside>
          <h2>What you’ll get</h2>
          {(
            [
              [
                ScanText,
                "Evidence review",
                "See each requirement beside the words that support it.",
              ],
              [
                ListChecks,
                "A brief and checklist",
                "Approve deliverables, responsibilities and exclusions.",
              ],
              [
                MessageSquareText,
                "Questions for the client",
                "Resolve blockers first, then copy a message you can send.",
              ],
            ] as const
          ).map(([Icon, title, desc]) => (
            <div className="step" key={String(title)}>
              <Icon />
              <div>
                <h3>{String(title)}</h3>
                <p>{String(desc)}</p>
              </div>
            </div>
          ))}
          <div className="foot">
            This session stays in memory. Copy your work before you refresh or
            close this tab.
          </div>
        </aside>
      </div>
    </main>
  );
}
