import { useState } from 'react';

const DEFAULT_ARRAY = [3, 8, 12, 17, 23, 31, 38, 42, 56];
const DEFAULT_TARGET = 31;

export default function ConceptCardPanel({ problem }) {
  const [notesOpen, setNotesOpen] = useState(true);
  const array = problem?.array || DEFAULT_ARRAY;
  const target = problem?.target ?? DEFAULT_TARGET;

  return (
    <aside className="concept-panel" aria-label="Binary Search Concept Card and Practice Problem">
      <section className="card problem-card">
        <div className="card-header-row">
          <h2>Practice Problem</h2>
          <span className="target-badge">Target: {target}</span>
        </div>

        <p className="problem-instruction">
          Trace how Binary Search locates <strong>{target}</strong> in this ascending sorted array:
        </p>

        <div className="array-grid" role="group" aria-label="Sorted input array with zero-based indices">
          {array.map((value, index) => (
            <div className="array-cell" key={index}>
              <span className="array-index" aria-label={`Index ${index}`}>
                {index}
              </span>
              <span className="array-value">{value}</span>
            </div>
          ))}
        </div>

        <ul className="checklist">
          <li>Initial <code>low</code> and <code>high</code> bounds</li>
          <li>Each <code>mid</code> index and <code>array[mid]</code> value</li>
          <li>Boundary updates (<code>low</code> / <code>high</code>)</li>
          <li>Final index and total middle elements inspected</li>
        </ul>
      </section>

      <section className="card notes-card">
        <div className="card-header-row">
          <h2>Concept Card: Binary Search</h2>
          <button
            type="button"
            className="btn-link"
            onClick={() => setNotesOpen((prev) => !prev)}
            aria-expanded={notesOpen}
            aria-controls="concept-notes-body"
          >
            {notesOpen ? 'Hide Notes' : 'Show Notes'}
          </button>
        </div>

        {notesOpen && (
          <div id="concept-notes-body" className="notes-body">
            <p>
              <strong>Learning Objective:</strong> Explain how Binary Search works on a sorted
              array, trace search boundary updates, and identify the target’s position.
            </p>
            <ol className="notes-list">
              <li>Initialize <code>low = 0</code> and <code>high = n - 1</code>.</li>
              <li>Compute <code>mid = floor((low + high) / 2)</code>.</li>
              <li>
                Compare <code>array[mid]</code> with target:
                <ul>
                  <li>Equal → target found.</li>
                  <li>Smaller than target → <code>low = mid + 1</code>.</li>
                  <li>Greater than target → <code>high = mid - 1</code>.</li>
                </ul>
              </li>
              <li>Repeat while <code>low &lt;= high</code>; if <code>low &gt; high</code>, target is absent.</li>
            </ol>
            <p className="notes-meta">
              0-indexed • Ascending sorted distinct elements • Time: <code>O(log n)</code> • Space:{' '}
              <code>O(1)</code>
            </p>
          </div>
        )}
      </section>
    </aside>
  );
}
