import { inr } from '../lib/format.js';

// Per-module / per-lab price breakdown and the summary card, as laid out on the Figma pricing step.
const Amount = ({ children, missing }) => (
  <span className="mono">{missing ? 'Price not set' : children}</span>
);

export function QuoteBreakdown({ quote }) {
  return (
    <div className="pq">
      {quote.modules.map((m) => (
        <div key={m.module_id} className="card pq-card">
          <div className="pq-module">
            <strong>{m.name}</strong>
            <Amount missing={m.price_missing}>{inr(m.amount)}</Amount>
          </div>
          {m.lines.map((l) => (
            <div key={l.room}>
              <div className="pq-lab">
                <span>
                  {m.name} Lab {String(l.room).padStart(2, '0')}
                </span>
                <Amount missing={m.price_missing}>{inr(l.amount)}</Amount>
              </div>
              <div className="pq-row">
                <span>
                  Kits{' '}
                  <span className="muted small">
                    {l.kits} kits{m.price_missing ? '' : ` × ${inr(m.kit_unit_price)}`}
                  </span>
                </span>
                <Amount missing={m.price_missing}>{inr(l.amount)}</Amount>
              </div>
            </div>
          ))}
          {m.faculty_amount > 0 && (
            <div className="pq-row">
              <span>
                Faculty{' '}
                <span className="muted small">
                  On-site training · {quote.faculty_onsite?.sessions ?? ''} sessions (
                  {quote.faculty_onsite?.free_sessions ?? 0} included)
                </span>
              </span>
              <Amount>{inr(m.faculty_amount)}</Amount>
            </div>
          )}
          <div className="pq-total">
            <span>{m.name} Total</span>
            <Amount missing={m.price_missing}>{inr(m.amount)}</Amount>
          </div>
        </div>
      ))}

      {quote.faculty_offsite?.amount > 0 && (
        <div className="card pq-card">
          <div className="pq-module">
            <strong>Off-site training</strong>
            <Amount>{inr(quote.faculty_offsite.amount)}</Amount>
          </div>
          <div className="pq-row">
            <span>
              Faculty{' '}
              <span className="muted small">
                {quote.faculty_offsite.teachers} teachers × {inr(quote.faculty_offsite.unit_price)}
              </span>
            </span>
            <Amount>{inr(quote.faculty_offsite.amount)}</Amount>
          </div>
        </div>
      )}

      {quote.infrastructure.lines.length > 0 && (
        <div className="card pq-card">
          <div className="pq-module">
            <strong>Lab configuration</strong>
            <Amount>{inr(quote.infrastructure.amount)}</Amount>
          </div>
          {quote.infrastructure.lines.map((l) => (
            <div key={`${l.room}-${l.code}`} className="pq-row">
              <span>
                Room {l.room} <span className="muted small">{l.label}</span>
              </span>
              <span className="mono">{l.amount ? inr(l.amount) : 'On request'}</span>
            </div>
          ))}
        </div>
      )}

      {!quote.modules.length && <div className="empty">Nothing priced yet.</div>}
    </div>
  );
}

export function QuoteSummary({ quote }) {
  return (
    <aside className="card pq-summary">
      <div className="pq-sum-row">
        <span>Subtotal (all modules)</span>
        <span className="mono">{inr(quote.subtotal)}</span>
      </div>
      <div className="pq-sum-row">
        <span>Taxes (GST {quote.gst_percent}%)</span>
        <span className="mono">{inr(quote.gst_amount)}</span>
      </div>
      <div className="eyebrow pq-label">TOTAL CONFIGURED INVESTMENT</div>
      <div className="pq-grand">{inr(quote.total)}</div>
      <div className="muted small mono">
        {quote.total_students} students · {quote.total_modules} modules · {quote.total_labs} labs
      </div>
    </aside>
  );
}
