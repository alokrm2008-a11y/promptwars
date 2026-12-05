export default function StatusBar({ session, fallbackUsed }) {
  const turn = session?.currentTurn ?? 0;
  const hints = session?.hintCount ?? 0;
  const clarificationUsed = Boolean(session?.clarificationUsed);
  const status = session?.status || 'active';

  return (
    <div className="status-section">
      <div className="status-bar" role="status" aria-label="Session progress">
        <div className="status-pill">
          <span className="status-label">Turn</span>
          <strong>{turn} / 3</strong>
        </div>
        <div className="status-pill">
          <span className="status-label">Hints</span>
          <strong>{hints} / 2</strong>
        </div>
        <div className="status-pill">
          <span className="status-label">Clarification</span>
          <strong>{clarificationUsed ? 'Used (1/1)' : 'Available'}</strong>
        </div>
        <div className={`status-pill status-${status}`}>
          <span className="status-label">Status</span>
          <strong>{status === 'completed' ? 'Completed' : 'Active'}</strong>
        </div>
      </div>

      {fallbackUsed && (
        <div className="banner banner-warning" role="alert">
          <strong>Fallback Mode Active:</strong> The Gemini AI service was temporarily unavailable,
          so rule-based guidance was used for this response.
        </div>
      )}
    </div>
  );
}
