import { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { configurator } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { Alert } from '../components/ui.jsx';
import { studentsForGrade } from '../lib/calc.js';
import { dateTime, inr } from '../lib/format.js';

const Row = ({ k, v }) => (
  <div className="dt-row">
    <span className="muted">{k}</span>
    <span className="right">{v}</span>
  </div>
);
const Sub = ({ children }) => <div className="dt-sub">{children}</div>;

export default function QuoteDetailPage() {
  const { id } = useParams();
  const { can } = useAuth();
  const [q, setQ] = useState(null);
  const [grades, setGrades] = useState(null); // grade id -> grade number (only for display)
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const load = useCallback(() => {
    setError('');
    setQ(null);
    configurator
      .get(id)
      .then(setQ)
      .catch((e) => setError(e.message));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!can('configurator:use')) return;
    configurator
      .bootstrap()
      .then((d) => setGrades(Object.fromEntries(d.grades.map((g) => [g.id, g.grade_number]))))
      .catch(() => {});
  }, [can]);

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy this link', window.location.href);
    }
  };

  if (error)
    return (
      <div className="dt-page">
        <div className="dt-wrap">
          <Alert>{error}</Alert>
          <div className="row-gap">
            <button type="button" className="btn primary" onClick={load}>
              Try again
            </button>
            <Link className="btn" to="/dashboard">
              Back to dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  if (!q)
    return (
      <div className="dt-page" aria-busy="true">
        <div className="dt-wrap">
          <span
            className="skeleton"
            style={{ display: 'block', width: '55%', height: 32, marginBottom: 12 }}
          />
          <span className="skeleton" style={{ display: 'block', width: '35%', marginBottom: 24 }} />
          <span
            className="skeleton"
            style={{ display: 'block', width: '100%', height: 90, marginBottom: 16 }}
          />
          <span className="skeleton" style={{ display: 'block', width: '100%', height: 160 }} />
        </div>
      </div>
    );

  const { quote, state } = q;
  const place = [q.institution, q.location].filter(Boolean).join(' · ');
  const gradeNos = (ids) =>
    grades
      ? ids
          .map((g) => grades[g])
          .filter(Boolean)
          .join(', ')
      : '';
  const stats = [
    { label: 'INSTITUTION', value: q.institution, wide: true },
    { label: 'STUDENTS', value: quote.total_students },
    { label: 'MODULES', value: quote.total_modules },
    { label: 'LABS', value: quote.total_labs },
    { label: 'CONFIGURED AMOUNT', value: inr(quote.total) },
  ];

  return (
    <div className="dt-page">
      <div className="dt-wrap">
        <header className="dt-top">
          <div className="dt-mark">
            <span className="m">M</span>
            <span className="t">
              MAKERSPACE
              <br />
              MASTERS
            </span>
          </div>
          <Link className="btn" to="/dashboard">
            Back to dashboard
          </Link>
        </header>

        <h1 className="dt-title">Your Makerspace Configuration</h1>
        <p className="muted small dt-place">
          {place}{' '}
          <span className="dt-ref mono">
            · {q.reference} · Saved {dateTime(q.created_at)}
          </span>
        </p>

        <div className="row-gap dt-actions">
          <button type="button" className="btn primary" onClick={() => window.print()}>
            Generate Proposal
          </button>
          <button type="button" className="btn" onClick={share}>
            {copied ? 'Link copied' : 'Share Configuration'}
          </button>
        </div>

        <div className="dt-stats">
          {stats.map((s) => (
            <div key={s.label} className={s.wide ? 'dt-stat wide' : 'dt-stat'}>
              <div className="dt-stat-label">{s.label}</div>
              <div className="dt-stat-value">{s.value}</div>
            </div>
          ))}
        </div>

        {quote.warnings?.length > 0 && (
          <div className="alert warning">{quote.warnings.join(' · ')}</div>
        )}

        {quote.modules.map((m) => {
          const entry = state.modules.find((x) => x.module_id === m.module_id);
          const students = (entry?.grade_ids ?? []).reduce(
            (n, gid) => n + studentsForGrade(state.grades.find((g) => g.grade_id === gid) || {}),
            0,
          );
          return (
            <section key={m.module_id} className="dt-module">
              <div className="dt-module-label mono">
                {m.name.toUpperCase()} · {m.lines.length} LAB{m.lines.length === 1 ? '' : 'S'} ·{' '}
                {m.price_missing ? 'PRICE NOT SET' : inr(m.amount)}
              </div>
              {m.lines.map((l) => {
                const infra = quote.infrastructure.lines.filter((x) => x.room === l.room);
                return (
                  <div key={l.room} className="card dt-lab">
                    <div className="dt-lab-head">
                      <strong>
                        {m.name} Lab {String(l.room).padStart(2, '0')}
                      </strong>
                      <strong className="mono">
                        {m.price_missing ? 'Price not set' : inr(l.amount)}
                      </strong>
                    </div>
                    <div className="dt-lab-body">
                      <Row
                        k="Students"
                        v={`${students}${gradeNos(entry?.grade_ids ?? []) ? ` (Grades ${gradeNos(entry.grade_ids)})` : ''}`}
                      />
                      {state.labs?.workstations_per_room ? (
                        <Row k="Workstations" v={state.labs.workstations_per_room} />
                      ) : null}
                      <Row
                        k="Room"
                        v={
                          state.labs?.students_per_room
                            ? `Room ${l.room} · ${state.labs.students_per_room} students`
                            : `Room ${l.room}`
                        }
                      />
                      <Sub>KITS</Sub>
                      <Row
                        k={`${m.name} student kit · 1 kit per ${m.students_per_kit}`}
                        v={`×${l.kits}`}
                      />
                      <Row k="Kit price" v={m.price_missing ? 'Not set' : inr(m.kit_unit_price)} />
                      {infra.length > 0 && (
                        <>
                          <Sub>LAB CONFIGURATION</Sub>
                          {infra.map((x) => (
                            <Row
                              key={x.code}
                              k={x.label}
                              v={x.amount ? inr(x.amount) : 'On request'}
                            />
                          ))}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
              {m.faculty_amount > 0 && (
                <div className="card dt-lab">
                  <div className="dt-lab-head">
                    <strong>{m.name} · On-site faculty training</strong>
                    <strong className="mono">{inr(m.faculty_amount)}</strong>
                  </div>
                  <div className="dt-lab-body">
                    <Row
                      k="Sessions"
                      v={`${quote.faculty_onsite?.sessions ?? ''} (${quote.faculty_onsite?.free_sessions ?? 0} included)`}
                    />
                  </div>
                </div>
              )}
            </section>
          );
        })}

        {quote.faculty_offsite?.amount > 0 && (
          <section className="dt-module">
            <div className="dt-module-label mono">
              OFF-SITE TRAINING · {inr(quote.faculty_offsite.amount)}
            </div>
            <div className="card dt-lab">
              <div className="dt-lab-body">
                <Row
                  k="Teachers"
                  v={`${quote.faculty_offsite.teachers} × ${inr(quote.faculty_offsite.unit_price)}`}
                />
              </div>
            </div>
          </section>
        )}

        <section className="dt-module">
          <div className="dt-module-label mono">CUSTOMER</div>
          <div className="card dt-lab">
            <div className="dt-lab-body">
              <Row k="Name" v={`${q.first_name} ${q.last_name ?? ''}`.trim()} />
              <Row k="Email" v={q.email} />
              {q.phone && <Row k="Phone" v={q.phone} />}
              <Row k="Role · Board" v={[q.role, q.board].filter(Boolean).join(' · ') || '—'} />
              <Row k="Timeline" v={q.timeline || '—'} />
              {q.comments && <Row k="Comments" v={q.comments} />}
            </div>
          </div>
        </section>

        <aside className="card dt-total">
          <div className="pq-sum-row">
            <span>Subtotal (all modules)</span>
            <span className="mono">{inr(quote.subtotal)}</span>
          </div>
          <div className="pq-sum-row">
            <span>Taxes (GST {quote.gst_percent}%)</span>
            <span className="mono">{inr(quote.gst_amount)}</span>
          </div>
          <div className="pq-sum-row grand">
            <span>Total configured investment</span>
            <span className="mono">{inr(quote.total)}</span>
          </div>
        </aside>
      </div>
    </div>
  );
}
