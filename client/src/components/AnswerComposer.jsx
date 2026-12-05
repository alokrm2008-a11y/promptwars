const MAX_CHARS = 2000;

export default function AnswerComposer({
  draft,
  onDraftChange,
  onSubmit,
  onShowSolution,
  isSubmitting,
  isCompleted,
  nextStepHint,
}) {
  const handleSubmit = (event) => {
    event.preventDefault();
    if (isSubmitting || isCompleted) return;
    onSubmit();
  };

  return (
    <form className="card composer-card" onSubmit={handleSubmit}>
      <label htmlFor="learner-answer-input" className="composer-label">
        Your Binary Search Trace or Clarifying Question
      </label>

      {nextStepHint && !isCompleted && (
        <p className="composer-hint" id="composer-next-step">
          {nextStepHint}
        </p>
      )}

      <textarea
        id="learner-answer-input"
        className="composer-textarea"
        rows={4}
        maxLength={MAX_CHARS}
        value={draft}
        onChange={(e) => onDraftChange(e.target.value)}
        placeholder={
          isCompleted
            ? 'This session is complete. Click Start New Run to begin a fresh attempt.'
            : 'Explain initial low/high, each mid index & value, boundary updates, final index, and total middle elements inspected...'
        }
        disabled={isSubmitting || isCompleted}
        aria-describedby={!isCompleted && nextStepHint ? 'composer-next-step' : undefined}
      />

      <div className="composer-footer">
        <span className="char-counter" aria-live="off">
          {draft.length} / {MAX_CHARS}
        </span>

        <div className="composer-actions">
          <button
            type="button"
            className="btn btn-outline"
            onClick={onShowSolution}
            disabled={isSubmitting || isCompleted}
          >
            Show Solution
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={isSubmitting || isCompleted}
          >
            {isSubmitting ? 'Submitting...' : 'Submit Answer'}
          </button>
        </div>
      </div>
    </form>
  );
}
