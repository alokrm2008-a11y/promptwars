const TYPE_LABELS = {
  prompt: 'Challenge Prompt',
  answer: 'Your Response',
  hint: 'Tutor Hint',
  clarification: 'Clarification',
  redirect: 'Tutor Redirect',
  solution: 'Worked Solution',
  solution_request: 'Solution Requested',
  assessment: 'Tutor Assessment',
};

export default function ConversationFeed({ history, isSubmitting }) {
  return (
    <section
      className="card conversation-card"
      aria-label="Tutoring conversation"
      aria-live="polite"
    >
      <h2 className="sr-only">Conversation History</h2>
      <div className="conversation-list">
        {history.map((entry, idx) => {
          const isLearner = entry.role === 'learner';
          const badge = TYPE_LABELS[entry.type] || entry.role;
          return (
            <article
              key={`${entry.turn}-${entry.type}-${idx}`}
              className={`message-bubble ${isLearner ? 'message-learner' : 'message-tutor'}`}
            >
              <div className="message-meta">
                <span className="message-role">{isLearner ? 'Learner' : 'AI Tutor'}</span>
                <span className="message-badge">{badge}</span>
                {entry.turn > 0 && <span className="message-turn">Turn {entry.turn}</span>}
              </div>
              <div className="message-content">{entry.content}</div>
            </article>
          );
        })}

        {isSubmitting && (
          <div className="message-bubble message-tutor message-loading" aria-busy="true">
            <div className="message-meta">
              <span className="message-role">AI Tutor</span>
              <span className="message-badge">Evaluating</span>
            </div>
            <div className="message-content">Analyzing your trace...</div>
          </div>
        )}
      </div>
    </section>
  );
}
