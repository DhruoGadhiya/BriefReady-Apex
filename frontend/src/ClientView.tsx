import { useState } from "react";
import { ArrowLeft, CheckCircle2, Copy, ShieldAlert } from "lucide-react";
import { formatClientReply, type ClientReviewPayload } from "./clientLink";

const priorityLabel = ["Blocking", "Important", "Preference"] as const;

export function ClientView({
  payload,
  onCopy,
  onExit,
}: {
  payload: ClientReviewPayload;
  onCopy: (text: string) => void;
  onExit: () => void;
}) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const reply = formatClientReply(payload, answers);
  const answeredCount = payload.questions.filter(
    (q) => answers[q.key]?.trim(),
  ).length;

  return (
    <main className="clientView">
      <div className="clientCard">
        <div className="eyebrow">CLIENT CLARIFICATION</div>
        <h1>{payload.title}</h1>
        <p>
          Review the confirmed scope below and answer any open questions. Your
          replies stay in this browser until you copy and send them back.
        </p>

        {payload.agreed.length > 0 && (
          <section className="clientSection">
            <h2>
              <CheckCircle2 />
              Confirmed scope
            </h2>
            <ul>
              {payload.agreed.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </section>
        )}

        {payload.exclusions.length > 0 && (
          <section className="clientSection">
            <h2>
              <ShieldAlert />
              Out of scope
            </h2>
            <ul>
              {payload.exclusions.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </section>
        )}

        <section className="clientSection">
          <h2>
            Open questions ({answeredCount}/{payload.questions.length} answered)
          </h2>
          {!payload.questions.length ? (
            <p className="empty">No open questions remain for this brief.</p>
          ) : (
            <div className="clientQuestions">
              {payload.questions.map((q, i) => (
                <div className="clientQ" key={q.key}>
                  <div className="row">
                    <span className={"p" + q.priority + " statePill"}>
                      {priorityLabel[q.priority]}
                    </span>
                    <small>{q.why}</small>
                  </div>
                  <label htmlFor={"cq-" + i}>{q.label}</label>
                  <textarea
                    id={"cq-" + i}
                    rows={2}
                    placeholder="Type your answer here…"
                    value={answers[q.key] ?? ""}
                    onChange={(e) =>
                      setAnswers((prev) => ({
                        ...prev,
                        [q.key]: e.target.value,
                      }))
                    }
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        {reply && (
          <section className="clientSection">
            <h3>Reply ready to send</h3>
            <p className="sourceText clientReplyPreview">{reply}</p>
          </section>
        )}

        <div className="row">
          <button
            className="primary"
            disabled={!reply}
            onClick={() => onCopy(reply)}
          >
            <Copy />
            Copy reply to send back
          </button>
          <button onClick={onExit}>
            <ArrowLeft />
            Open BriefReady workspace
          </button>
        </div>
        <p className="hint">
          Privacy note: this review summary lives solely inside the URL{" "}
          <code>#hash</code> fragment and is never stored on a server.
        </p>
      </div>
    </main>
  );
}
