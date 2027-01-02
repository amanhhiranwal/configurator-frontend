import { inr } from '../lib/format.js';

// Itemised quote used on the Pricing step and on saved-quote pages.
export default function QuoteTable({ quote }) {
  const rows = [];
  quote.modules.forEach((m) => {
    m.lines.forEach((l) =>
      rows.push({
        key: `${m.module_id}-${l.room}`,
        label: l.label,
        detail: `Room ${l.room} · ${l.kits} kits${m.price_missing ? ' · kit price not set' : ` × ${inr(m.kit_unit_price)}`}`,
        amount: l.amount,
        missing: m.price_missing,
      }),
    );
    if (m.faculty_amount > 0) {
      rows.push({
        key: `${m.module_id}-fac`,
        label: `${m.name} · On-site faculty training`,
        detail: `${quote.faculty_onsite?.sessions ?? ''} sessions (${quote.faculty_onsite?.free_sessions ?? 0} included)`,
        amount: m.faculty_amount,
      });
    }
  });
  if (quote.faculty_offsite?.amount > 0) {
    rows.push({
      key: 'offsite',
      label: 'Off-site faculty training',
      detail: `${quote.faculty_offsite.teachers} teachers × ${inr(quote.faculty_offsite.unit_price)}`,
      amount: quote.faculty_offsite.amount,
    });
  }
  quote.infrastructure.lines.forEach((l) =>
    rows.push({
      key: `infra-${l.room}-${l.code}`,
      label: `Room ${l.room} · ${l.label}`,
      detail: 'Lab configuration',
      amount: l.amount,
      onRequest: !l.amount,
    }),
  );

  return (
    <div className="table-wrap">
      <table className="quote-table">
        <thead>
          <tr>
            <th>Item</th>
            <th>Details</th>
            <th className="right">Amount</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>
              <td>{r.label}</td>
              <td className="muted small">{r.detail}</td>
              <td className="right mono">
                {r.missing ? 'Price not set' : r.onRequest ? 'On request' : inr(r.amount)}
              </td>
            </tr>
          ))}
          {!rows.length && (
            <tr>
              <td colSpan={3} className="muted">
                Nothing priced yet.
              </td>
            </tr>
          )}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={2}>Subtotal</td>
            <td className="right mono">{inr(quote.subtotal)}</td>
          </tr>
          <tr>
            <td colSpan={2}>GST {quote.gst_percent}%</td>
            <td className="right mono">{inr(quote.gst_amount)}</td>
          </tr>
          <tr className="grand">
            <td colSpan={2}>Total estimate</td>
            <td className="right mono">{inr(quote.total)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
