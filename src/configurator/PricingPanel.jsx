import { inr } from '../lib/format.js';

export default function PricingPanel({ quote }) {
  const hasLines =
    quote && (quote.modules.length > 0 || quote.faculty_offsite || quote.infrastructure.amount > 0);

  return (
    <aside className="price-panel">
      <div className="price-body">
        <div className="eyebrow">ESTIMATED PRICING</div>
        {!hasLines && (
          <p className="muted small">
            Select modules to see a live estimate. It updates with every step.
          </p>
        )}

        {quote?.modules.map((m) => (
          <div key={m.module_id} className="price-group">
            <div className="price-row head">
              <span>{m.name}</span>
              <span className="mono">{inr(m.amount)}</span>
            </div>
            {m.lines.map((l) => (
              <div key={l.label} className="price-row sub">
                <span>{l.label}</span>
                <span className="mono">{m.price_missing ? 'Price TBD' : inr(l.amount)}</span>
              </div>
            ))}
            {m.faculty_amount > 0 && (
              <div className="price-row sub">
                <span>Faculty training</span>
                <span className="mono">{inr(m.faculty_amount)}</span>
              </div>
            )}
          </div>
        ))}

        {quote?.faculty_offsite && quote.faculty_offsite.amount > 0 && (
          <div className="price-group">
            <div className="price-row head">
              <span>Off-site training</span>
              <span className="mono">{inr(quote.faculty_offsite.amount)}</span>
            </div>
            <div className="price-row sub">
              <span>
                {quote.faculty_offsite.teachers} teachers × {inr(quote.faculty_offsite.unit_price)}
              </span>
            </div>
          </div>
        )}

        {quote?.infrastructure.lines.length > 0 && (
          <div className="price-group">
            <div className="price-row head">
              <span>Lab configuration</span>
              <span className="mono">{inr(quote.infrastructure.amount)}</span>
            </div>
            {quote.infrastructure.lines.map((l) => (
              <div key={`${l.room}-${l.code}`} className="price-row sub">
                <span>
                  Room {l.room} · {l.label}
                </span>
                <span className="mono">{l.amount ? inr(l.amount) : 'On request'}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="price-foot">
        <div className="price-row">
          <span>Subtotal</span>
          <span className="mono">{inr(quote?.subtotal)}</span>
        </div>
        <div className="price-row">
          <span>GST {quote?.gst_percent ?? 18}%</span>
          <span className="mono">{inr(quote?.gst_amount)}</span>
        </div>
        <div className="eyebrow total-label">TOTAL ESTIMATE</div>
        <div className="total">{inr(quote?.total)}</div>
        <div className="muted small mono">
          {quote?.total_students ?? 0} students · {quote?.total_modules ?? 0} modules ·{' '}
          {quote?.total_labs ?? 0} labs
        </div>
        {quote?.warnings.length > 0 && (
          <div className="warn small">{quote.warnings.join(' · ')}</div>
        )}
      </div>
    </aside>
  );
}
