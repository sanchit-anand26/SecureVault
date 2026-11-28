import { OLD_AFTER_DAYS, type HealthReport } from "@/lib/vault-health";

export default function SecurityScore({
  report,
  total,
}: {
  report: HealthReport;
  total: number;
}) {
  if (total === 0) return null;

  const issues = [
    report.weak.length && `${report.weak.length} weak`,
    report.reused.length && `${report.reused.length} reused`,
    report.old.length &&
      `${report.old.length} not changed in ${Math.round(OLD_AFTER_DAYS / 30)} months`,
  ].filter(Boolean);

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
    </section>
  );
}
