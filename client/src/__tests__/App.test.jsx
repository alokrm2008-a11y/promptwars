import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App.jsx';

const BASE_PROBLEM = {
  id: 'binary-search-31',
  title: 'Binary Search Trace',
  array: [3, 8, 12, 17, 23, 31, 38, 42, 56],
  target: 31,
  prompt: 'Trace Binary Search on [3, 8, 12, 17, 23, 31, 38, 42, 56] for target 31.',
};

function makeSession(overrides = {}) {
  return {
    sessionId: '11111111-1111-4111-8111-111111111111',
    currentTurn: 0,
    hintCount: 0,
    clarificationUsed: false,
    conversationHistory: [
      {
        role: 'tutor',
        type: 'prompt',
        content: BASE_PROBLEM.prompt,
        turn: 0,
        timestamp: '2026-12-05T06:00:00.000Z',
      },
    ],
    status: 'active',
    understandingLevel: null,
    assessmentReason: null,
    nextStep: 'Submit your Binary Search trace for target 31.',
    solutionRevealed: false,
    ...overrides,
  };
}

function mockFetchOk(payload, status = 200) {
  return Promise.resolve({
    ok: true,
    status,
    json: () => Promise.resolve(payload),
  });
}

function mockFetchError(errorMsg, status = 502) {
  return Promise.resolve({
    ok: false,
    status,
    json: () => Promise.resolve({ error: errorMsg }),
  });
}

describe('The AI Learning Companion UI', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('1. renders the always-visible practice problem, concept notes, and initial counters', async () => {
    global.fetch = vi.fn(() =>
      mockFetchOk({ session: makeSession(), problem: BASE_PROBLEM }, 201)
    );

    render(<App />);

    expect(await screen.findByText('Target: 31')).toBeInTheDocument();
    expect(screen.getByText('56')).toBeInTheDocument();
    expect(screen.getByText(/Concept Card: Binary Search/i)).toBeInTheDocument();
    expect(screen.getByText('0 / 3')).toBeInTheDocument();
    expect(screen.getByText('0 / 2')).toBeInTheDocument();
    expect(screen.getByText(BASE_PROBLEM.prompt)).toBeInTheDocument();
  });

  it('2. submits an answer, updates counters/history from backend, and shows fallback notice when fallbackUsed is true', async () => {
    const user = userEvent.setup();
    const updatedSession = makeSession({
      currentTurn: 1,
      hintCount: 1,
      conversationHistory: [
        ...makeSession().conversationHistory,
        { role: 'learner', type: 'answer', content: 'Index 2?', turn: 1 },
        {
          role: 'tutor',
          type: 'hint',
          content: '[Fallback Mode]\n\nHint 1: Check mid = 4.',
          turn: 1,
        },
      ],
    });

    global.fetch = vi
      .fn()
      .mockImplementationOnce(() =>
        mockFetchOk({ session: makeSession(), problem: BASE_PROBLEM }, 201)
      )
      .mockImplementationOnce(() =>
        mockFetchOk({
          session: updatedSession,
          tutorMessage: '[Fallback Mode]\n\nHint 1: Check mid = 4.',
          fallbackUsed: true,
        })
      );

    render(<App />);
    const textarea = await screen.findByLabelText(/Your Binary Search Trace/i);

    await user.type(textarea, 'Index 2?');
    await user.click(screen.getByRole('button', { name: /Submit Answer/i }));

    expect(await screen.findByText('1 / 3')).toBeInTheDocument();
    expect(screen.getByText('1 / 2')).toBeInTheDocument();
    expect(screen.getByText(/Fallback Mode Active:/i)).toBeInTheDocument();
    expect(textarea).toHaveValue('');
  });

  it('3. preserves learner draft when an API request fails', async () => {
    const user = userEvent.setup();
    global.fetch = vi
      .fn()
      .mockImplementationOnce(() =>
        mockFetchOk({ session: makeSession(), problem: BASE_PROBLEM }, 201)
      )
      .mockImplementationOnce(() =>
        mockFetchError('AI provider returned an invalid structured response.', 502)
      );

    render(<App />);
    const textarea = await screen.findByLabelText(/Your Binary Search Trace/i);

    await user.type(textarea, 'low=0, high=8');
    await user.click(screen.getByRole('button', { name: /Submit Answer/i }));

    expect(
      await screen.findByText(/AI provider returned an invalid structured response/i)
    ).toBeInTheDocument();
    expect(textarea).toHaveValue('low=0, high=8');
  });

  it('4. prevents duplicate submissions while an answer request is in flight', async () => {
    const user = userEvent.setup();
    let resolveAnswer;
    const pendingAnswer = new Promise((resolve) => {
      resolveAnswer = resolve;
    });

    global.fetch = vi
      .fn()
      .mockImplementationOnce(() =>
        mockFetchOk({ session: makeSession(), problem: BASE_PROBLEM }, 201)
      )
      .mockImplementationOnce(() => pendingAnswer);

    render(<App />);
    const textarea = await screen.findByLabelText(/Your Binary Search Trace/i);
    await user.type(textarea, 'My trace');

    const submitBtn = screen.getByRole('button', { name: /Submit Answer/i });
    await user.click(submitBtn);
    await user.click(submitBtn);

    expect(global.fetch).toHaveBeenCalledTimes(2); // 1 start + 1 answer

    resolveAnswer({
      ok: true,
      status: 200,
      json: () =>
        Promise.resolve({
          session: makeSession({ currentTurn: 1, hintCount: 1 }),
          tutorMessage: 'Hint 1',
          fallbackUsed: false,
        }),
    });

    await waitFor(() => expect(screen.getByText('1 / 3')).toBeInTheDocument());
  });

  it('5. Show Solution completes the run, renders Understanding Summary, disables controls, and Start New Run resets', async () => {
    const user = userEvent.setup();
    const completedSession = makeSession({
      currentTurn: 1,
      status: 'completed',
      solutionRevealed: true,
      understandingLevel: 'Getting Started',
      assessmentReason: 'Requested the worked reference solution.',
      nextStep: 'Review each step and click Start New Run.',
      conversationHistory: [
        ...makeSession().conversationHistory,
        { role: 'learner', type: 'solution_request', content: 'Show Solution', turn: 1 },
        { role: 'tutor', type: 'solution', content: 'Reference Solution: Index = 5.', turn: 1 },
      ],
    });

    global.fetch = vi
      .fn()
      .mockImplementationOnce(() =>
        mockFetchOk({ session: makeSession(), problem: BASE_PROBLEM }, 201)
      )
      .mockImplementationOnce(() =>
        mockFetchOk({
          session: completedSession,
          tutorMessage: 'Reference Solution: Index = 5.',
          fallbackUsed: false,
        })
      )
      .mockImplementationOnce(() => mockFetchOk({ session: makeSession() }));

    render(<App />);
    const showSolutionBtn = await screen.findByRole('button', { name: /Show Solution/i });
    await user.click(showSolutionBtn);

    expect(await screen.findByText('Getting Started')).toBeInTheDocument();
    expect(screen.getByText('Requested the worked reference solution.')).toBeInTheDocument();
    expect(screen.getByLabelText(/Your Binary Search Trace/i)).toBeDisabled();
    expect(screen.getByRole('button', { name: /Show Solution/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Submit Answer/i })).toBeDisabled();

    // Start New Run via summary button
    const resetButtons = screen.getAllByRole('button', { name: /Start New Run/i });
    await user.click(resetButtons[resetButtons.length - 1]);

    await waitFor(() => expect(screen.getByText('0 / 3')).toBeInTheDocument());
    expect(screen.queryByText('Understanding Summary')).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Your Binary Search Trace/i)).toBeEnabled();
  });
});
