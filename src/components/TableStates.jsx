export function TableSkeleton({ rows = 5, cols }) {
  return Array.from({ length: rows }, (_, r) => (
    <tr key={r} aria-hidden="true">
      {Array.from({ length: cols }, (_, c) => (
        <td key={c}>
          <span className="skeleton" style={{ width: `${50 + ((r + c) % 4) * 12}%` }} />
        </td>
      ))}
    </tr>
  ));
}

export function TableEmpty({ colSpan, title, message, action }) {
  return (
    <tr>
      <td colSpan={colSpan}>
        <div className="state-box">
          <strong>{title}</strong>
          {message && <p className="muted">{message}</p>}
          {action}
        </div>
      </td>
    </tr>
  );
}

export function TableError({ colSpan, message, onRetry }) {
  return (
    <tr>
      <td colSpan={colSpan}>
        <div className="state-box" role="alert">
          <strong>Something went wrong</strong>
          <p className="muted">{message || 'We could not load this data.'}</p>
          <button className="btn" onClick={onRetry}>
            Try again
          </button>
        </div>
      </td>
    </tr>
  );
}