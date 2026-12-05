const LEVEL_STYLES = {
  'Demonstrated Understanding': 'level-demonstrated',
  Developing: 'level-developing',
  'Getting Started': 'level-getting-started',
};

export default function UnderstandingSummary({ session, onStartNewRun, isBusy }) {
  if (!session || session.status !== 'completed') {
    return null;
  }

  const levelClass = LEVEL_STYLES[session.understandingLevel] || 'level-getting-started';

  return (
    <section
      className="card summary-card"
      aria-label="Understanding Summary"
      aria-live="polite"
    >
      <div className="summary-header">
        <div>
          <p className="eyebrow">Run Complete</p>
          <h2>Understanding Summary</h2>
        </div>
        <span className={`level-badge ${levelClass}`}>{session.understandingLevel}</span>
      </div>

      <div className="summary-grid">
        <div className="summary-block">
          <h3>Assessment Reason</h3>
          <p>{session.assessmentReason}</p>
        </div>

        <div className="summary-block">
          <h3>Recommended Next Step</h3>
          <p>{session.nextStep}</p>
        </div>
      </div>

      <div className="summary-footer">
        <button
          type="button"
          className="btn btn-primary"
          onClick={onStartNewRun}
          disabled={isBusy}
        >
          Start New Run
        </button>
      </div>
    </section>
  );
}
