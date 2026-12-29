import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { configurator } from '../../api.js';
import { useConfigurator } from '../ConfiguratorContext.jsx';
import { QuoteBreakdown, QuoteSummary } from '../../components/QuoteBreakdown.jsx';
import { Alert } from '../../components/ui.jsx';
import { IconArrowRight } from '../../components/icons.jsx';
import { inr } from '../../lib/format.js';

export default function PricingStep() {
  const { state, quote, reset, finishDraft } = useConfigurator();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(null);
  const [slot, setSlot] = useState(null);
  const navigate = useNavigate();

  // "Complete Configuration" lives in the wizard footer (rendered by Layout).
  useEffect(() => setSlot(document.getElementById('foot-actions')), []);

  const save = async () => {
    const missing = quote.modules.filter((m) => m.price_missing).map((m) => m.name);
    if (
      missing.length &&
      !window.confirm(`Kit price not set for: ${missing.join(', ')}. Save anyway?`)
    )
      return;
    setSaving(true);
    setError('');
    try {
      const res = await configurator.save(state);
      setSaved(res);
      await finishDraft();
      reset(); // the draft is now a saved quote
    } catch (e) {
      const fields =
        e.details && typeof e.details === 'object' ? Object.values(e.details).join(', ') : '';
      setError(`${e.message}${fields ? `: ${fields}` : ''}`);
    } finally {
      setSaving(false);
    }
  };

  if (!saved && !quote) return <p className="muted">Calculating…</p>;

  if (saved) {
    return (
      <section>
        <div className="success">
          <h1>Configuration saved</h1>
          <p>
            Reference <strong className="mono">{saved.reference}</strong> · Total{' '}
            <strong>{inr(saved.quote.total)}</strong>
          </p>
          <div className="row-gap">
            <Link className="btn primary lg" to={`/quotes/${saved.id}`}>
              View configuration
            </Link>
            <button
              type="button"
              className="btn lg"
              onClick={() => navigate('/configurator/customer')}
            >
              Start a new configuration
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section>
      <Alert>{error}</Alert>
      {quote.warnings.length > 0 && (
        <div className="alert warning">{quote.warnings.join(' · ')}</div>
      )}
      <div className="pricing-grid">
        <QuoteBreakdown quote={quote} />
        <QuoteSummary quote={quote} />
      </div>
      {slot &&
        createPortal(
          <>
            <button type="button" className="btn lg" onClick={() => window.print()}>
              Print
            </button>
            <button type="button" className="btn primary lg" disabled={saving} onClick={save}>
              {saving ? 'Saving…' : 'Complete Configuration'}{' '}
              <IconArrowRight width={16} height={16} />
            </button>
          </>,
          slot,
        )}
    </section>
  );
}
