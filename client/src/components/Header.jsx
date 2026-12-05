export default function Header({ onReset, isBusy, hasSession }) {
  return (
    <header className="app-header">
      <div className="app-header-inner">
        <div>
          <p className="eyebrow">PromptWars • Interactive AI Tutor</p>
          <h1>The AI Learning Companion</h1>
          <p className="subtitle">Teach, Don’t Tell — Binary Search Guided Discovery</p>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onReset}
          disabled={isBusy || !hasSession}
        >
          Start New Run
        </button>
      </div>
    </header>
  );
}
