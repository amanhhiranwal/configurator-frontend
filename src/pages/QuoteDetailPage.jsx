import { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { Alert } from '../components/ui.jsx';
import { studentsForGrade } from '../lib/calc.js';
import { inr } from '../lib/format.js';
import LabBody, { Row } from '../components/LabBody.jsx';
import { configurator, proposals, downloadProposalPdf, shares } from '../api.js';
export default function QuoteDetailPage() {
  const { id, token } = useParams();
  const { can } = useAuth();
  const [q, setQ] = useState(null);
  const [grades, setGrades] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [view, setView] = useState('2d');
  const [proposal, setProposal] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [proposalError, setProposalError] = useState('');
  const shared = !!token;
  const [hasLink, setHasLink] = useState(false);
  const [priceCheck, setPriceCheck] = useState(null);

  const load = useCallback(() => {
    setError('');
    setQ(null);
    (shared ? shares.view(token) : configurator.get(id))
      .then((d) => {
        setQ(d);
        setHasLink(!!d.share_id);
      })
      .catch((e) => setError(e.message));
  }, [id, token, shared]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (shared || !can('configurator:use')) return;
    configurator
      .bootstrap()
      .then((d) => setGrades(Object.fromEntries(d.grades.map((g) => [g.id, g.grade_number]))))
      .catch(() => {});
  }, [can, shared]);

  useEffect(() => {
    if (shared || !can('proposals:create')) return;
    proposals
      .list()
      .then((all) => setProposal(all.find((p) => p.configuration_id === Number(id)) ?? null))
      .catch(() => {});
  }, [id, can, shared]);

  useEffect(() => {
    if (!can('proposals:create')) return;
    proposals
      .list()
      .then((all) => setProposal(all.find((p) => p.configuration_id === Number(id)) ?? null))
      .catch(() => {});
  }, [id, can]);

  const generate = async () => {
    setGenerating(true);
    setProposalError('');
    try {
      const saved = await proposals.create(q.id);
      setProposal(saved);
      await downloadProposalPdf(saved);
    } catch (e) {
      setProposalError(e.message);
    } finally {
      setGenerating(false);
    }
  };

  const share = async () => {
    try {
      const { token: t } = await shares.create(id);
      const url = `${window.location.origin}/shared/${t}`;
      setHasLink(true);
      try {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        window.prompt('Copy this link', url);
      }
    } catch (e) {
      window.alert(e.message);
    }
  };

  const revoke = async () => {
    if (!window.confirm('Revoke all shared links for this configuration?')) return;
    try {
      await shares.revoke(id);
      setHasLink(false);
    } catch (e) {
      window.alert(e.message);
    }
  };

  useEffect(() => {
    setPriceCheck(null);
    if (shared || !q || !can('configurations:create')) return;
    configurator
      .requotePreview(id)
      .then(setPriceCheck)
      .catch(() => {});
  }, [q, id, shared, can]);

  const applyRequote = async () => {
    const msg = `Update total from ${inr(priceCheck.old_total)} to ${inr(priceCheck.new_total)}?`;
    if (!window.confirm(msg)) return;
    try {
      await configurator.requote(id);
      load();
    } catch (e) {
      window.alert(e.message);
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
            {!shared && (
              <Link className="btn" to="/dashboard">
                Back to dashboard
              </Link>
            )}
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
  const gradeMap = shared ? q.grade_numbers : grades;
  const gradeNos = (ids) =>
    gradeMap
      ? ids
          .map((g) => gradeMap[g])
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
          {shared ? (
            <span className="status">Shared configuration</span>
          ) : (
            <Link className="btn" to="/dashboard">
              Back to dashboard
            </Link>
          )}
        </header>

        <h1 className="dt-title">
          {shared
            ? `Makerspace Configuration for ${q.institution}`
            : 'Your Makerspace Configuration'}
        </h1>
        <p className="muted small dt-place">{shared ? 'Prepared by Makerspace Masters' : place}</p>

        {!shared && (
          <div className="row-gap dt-actions">
            <button
              type="button"
              className="btn primary"
              onClick={generate}
              disabled={generating || !can('proposals:create')}
            >
              {generating ? 'Preparing...' : proposal ? 'Download Proposal' : 'Generate Proposal'}
            </button>
            <button type="button" className="btn" onClick={share}>
              {copied ? 'Link copied' : 'Share Configuration'}
            </button>
            {hasLink && (
              <button type="button" className="btn danger" onClick={revoke}>
                Revoke Link
              </button>
            )}
          </div>
        )}

        {proposalError && <Alert>{proposalError}</Alert>}

        {priceCheck?.changed && (
          <div className="alert warning">
            Prices have changed: {inr(priceCheck.old_total)} → {inr(priceCheck.new_total)}{' '}
            <button type="button" className="btn" onClick={applyRequote}>
              Re-quote
            </button>
          </div>
        )}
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

        <div className="dt-toggle">
          {['2d', '3d'].map((v) => (
            <button
              key={v}
              type="button"
              className={view === v ? 'on' : ''}
              onClick={() => setView(v)}
            >
              {v.toUpperCase()}
            </button>
          ))}
        </div>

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
                    <LabBody
                      state={state}
                      room={l.room}
                      students={students}
                      grades={gradeNos(entry?.grade_ids ?? [])}
                      ratio={m.students_per_kit}
                      view={view}
                      infra={infra.map((x) => ({ ...x, price: inr(x.amount) }))}
                    >
                      <div className="dt-sub">KITS</div>
                      <Row
                        k={`${m.name} student kit · 1 kit per ${m.students_per_kit}`}
                        v={`×${l.kits}`}
                      />
                      <Row k="Kit price" v={m.price_missing ? 'Not set' : inr(m.kit_unit_price)} />
                    </LabBody>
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

        {!shared && (
          <section className="dt-module">
            <div className="dt-module-label mono">CUSTOMER</div>
            <div className="card dt-lab">
              <div className="dt-lab-body">
                <Row k="Name" v={`${q.first_name} ${q.last_name ?? ''}`.trim()} />
                <Row k="Email" v={q.email} />
                {q.phone && <Row k="Phone" v={q.phone} />}
                <Row k="Role · Board" v={[q.role, q.board].filter(Boolean).join(' · ') || '—'} />
                {/* <Row k="Timeline" v={q.timeline || '—'} /> */}
                {q.comments && <Row k="Comments" v={q.comments} />}
              </div>
            </div>
          </section>
        )}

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
