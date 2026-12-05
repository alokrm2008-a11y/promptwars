import { useCallback, useEffect, useRef, useState } from 'react';
import AnswerComposer from './components/AnswerComposer.jsx';
import ConceptCardPanel from './components/ConceptCardPanel.jsx';
import ConversationFeed from './components/ConversationFeed.jsx';
import Header from './components/Header.jsx';
import StatusBar from './components/StatusBar.jsx';
import UnderstandingSummary from './components/UnderstandingSummary.jsx';
import {
  requestTutorSolution,
  resetTutorSession,
  startTutorSession,
  submitTutorAnswer,
} from './services/api.js';

export default function App() {
  const [session, setSession] = useState(null);
  const [problem, setProblem] = useState(null);
  const [draft, setDraft] = useState('');
  const [isInitializing, setIsInitializing] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fallbackUsed, setFallbackUsed] = useState(false);
  const [error, setError] = useState(null);
  const inFlightRef = useRef(false);

  const initializeSession = useCallback(async () => {
    setIsInitializing(true);
    setError(null);
    try {
      const data = await startTutorSession();
      setSession(data.session);
      setProblem(data.problem);
      setFallbackUsed(false);
      setDraft('');
    } catch (err) {
      setError(err.message || 'Failed to start tutoring session.');
    } finally {
      setIsInitializing(false);
    }
  }, []);

  useEffect(() => {
    initializeSession();
  }, [initializeSession]);

  const handleAnswerSubmit = async () => {
    if (!session || session.status === 'completed' || inFlightRef.current) {
      return;
    }

    inFlightRef.current = true;
    setIsSubmitting(true);
    setError(null);

    try {
      const result = await submitTutorAnswer(session.sessionId, draft);
      setSession(result.session);
      if (result.fallbackUsed) {
        setFallbackUsed(true);
      }
      setDraft('');
    } catch (err) {
      // Preserve learner draft on failure so they can retry without retyping
      setError(err.message || 'Failed to submit answer.');
    } finally {
      inFlightRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleShowSolution = async () => {
    if (!session || session.status === 'completed' || inFlightRef.current) {
      return;
    }

    inFlightRef.current = true;
    setIsSubmitting(true);
    setError(null);

    try {
      const result = await requestTutorSolution(session.sessionId);
      setSession(result.session);
      if (result.fallbackUsed) {
        setFallbackUsed(true);
      }
    } catch (err) {
      setError(err.message || 'Failed to reveal solution.');
    } finally {
      inFlightRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleStartNewRun = async () => {
    if (inFlightRef.current) {
      return;
    }

    inFlightRef.current = true;
    setIsSubmitting(true);
    setError(null);

    try {
      if (session?.sessionId) {
        const result = await resetTutorSession(session.sessionId);
        setSession(result.session);
      } else {
        const data = await startTutorSession();
        setSession(data.session);
        setProblem(data.problem);
      }
      setFallbackUsed(false);
      setDraft('');
    } catch (err) {
      // If session expired/404, start a brand new session
      if (err.status === 404) {
        try {
          const data = await startTutorSession();
          setSession(data.session);
          setProblem(data.problem);
          setFallbackUsed(false);
          setDraft('');
          return;
        } catch (startErr) {
          setError(startErr.message || 'Failed to start a new session.');
          return;
        }
      }
      setError(err.message || 'Failed to reset session.');
    } finally {
      inFlightRef.current = false;
      setIsSubmitting(false);
    }
  };

  const isCompleted = session?.status === 'completed';

  return (
    <div className="app-shell">
      <Header
        onReset={handleStartNewRun}
        isBusy={isInitializing || isSubmitting}
        hasSession={Boolean(session)}
      />

      <main className="workspace">
        <ConceptCardPanel problem={problem} />

        <div className="tutor-column">
          <StatusBar session={session} fallbackUsed={fallbackUsed} />

          {error && (
            <div className="banner banner-error" role="alert">
              <span>{error}</span>
              {!session && (
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={initializeSession}
                  disabled={isInitializing}
                >
                  Retry Connection
                </button>
              )}
            </div>
          )}

          {isInitializing && !session ? (
            <section className="card" aria-busy="true">
              <p>Starting your Binary Search tutoring session...</p>
            </section>
          ) : (
            <>
              <ConversationFeed
                history={session?.conversationHistory || []}
                isSubmitting={isSubmitting}
              />

              <AnswerComposer
                draft={draft}
                onDraftChange={setDraft}
                onSubmit={handleAnswerSubmit}
                onShowSolution={handleShowSolution}
                isSubmitting={isSubmitting}
                isCompleted={isCompleted}
                nextStepHint={session?.nextStep}
              />

              <UnderstandingSummary
                session={session}
                onStartNewRun={handleStartNewRun}
                isBusy={isSubmitting}
              />
            </>
          )}
        </div>
      </main>
    </div>
  );
}
