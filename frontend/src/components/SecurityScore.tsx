import { OLD_AFTER_DAYS, type HealthReport } from "@/lib/vault-health";

export type BreachCheckState = "idle" | "running" | "done" | "error";

export default function SecurityScore({
  report,
  total,
  breachCheck,
  onCheckBreaches,
}: {
  report: HealthReport;
  total: number;
  breachCheck: BreachCheckState;
  onCheckBreaches: () => void;
}) {
  if (total === 0) return null;

  const issues = [
    report.breached.length && `${report.breached.length} breached`,
    report.weak.length && `${report.weak.length} weak`,
    report.reused.length && `${report.reused.length} reused`,
    report.old.length &&
      `${report.old.length} not changed in ${Math.round(OLD_AFTER_DAYS / 30)} months`,
  ].filter(Boolean);

  const n = report.breached.length;

  return (
    <section className="card" aria-label="Security score">
      <div className="row spread">
        <h2>Security score</h2>
        <span className="score">{report.score}</span>
      </div>
      <div className="meter" role="progressbar" aria-valuenow={report.score}
        aria-valuemin={0} aria-valuemax={100}>
        <div style={{ width: `${report.score}%` }} />
      </div>
      <p className="muted">
        {issues.length === 0
          ? "No weak, reused or old passwords."
          : `${issues.join(", ")}. Edit an item and use Generate to replace its password.`}
      </p>
      <button onClick={onCheckBreaches} disabled={breachCheck === "running"}>
        {breachCheck === "running" ? "Checking..." : "Check for breached passwords"}
      </button>
      <p className="muted">
        <small>
          Sends only the first 5 characters of each password&apos;s SHA-1 hash to
          haveibeenpwned.com. Your passwords never leave your browser.
        </small>
      </p>
      {breachCheck === "done" && (
        <p role="status">
          {n === 0
            ? "None of your passwords appear in known data breaches."
            : `${n} password${n === 1 ? " appears" : "s appear"} in known data breaches. Change ${n === 1 ? "it" : "them"} now.`}
        </p>
      )}
      {breachCheck === "error" && (
        <p className="error" role="alert">
          Could not reach the breach service. Try again later.
        </p>
      )}
    </section>
  );
}
