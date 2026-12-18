import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { audit } from '../api.js';
import { TableEmpty, TableError, TableSkeleton } from '../components/TableStates.jsx';

const PAGE_SIZE = 20;

const ACTION_CLASS = { CREATE: 'badge on', UPDATE: 'badge', DELETE: 'badge off' };

const formatTime = (iso) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

const ISO_RE = /^\d{4}-\d{2}-\d{2}T/;

// Ye technical fields dikhane ki zarurat nahi
const HIDDEN_KEYS = ['id', 'created_at', 'updated_at'];

const prettyKey = (k) => {
  const words = k.replace(/_id$/, '').replace(/_/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};

function prettyValue(v) {
  if (v === undefined || v === null || v === '') return <span className="muted">—</span>;
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  if (typeof v === 'string' && ISO_RE.test(v)) return formatTime(v);
  if (Array.isArray(v)) return v.length ? v.join(', ') : <span className="muted">—</span>;
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

const cell = { padding: '6px 12px', verticalAlign: 'top' };
const head = { ...cell, textAlign: 'left', fontWeight: 600 };

function Details({ row }) {
  if (row.action === 'UPDATE') {
    const b = row.before_data || {};
    const a = row.after_data || {};
    const keys = [...new Set([...Object.keys(b), ...Object.keys(a)])].filter(
      (k) => !HIDDEN_KEYS.includes(k) && JSON.stringify(b[k]) !== JSON.stringify(a[k]),
    );
    if (!keys.length) return <span className="muted">No field changes</span>;
    return (
      <table style={{ width: 'auto' }}>
        <thead>
          <tr>
            <th style={head}>Field</th>
            <th style={head}>Before</th>
            <th style={head}>After</th>
          </tr>
        </thead>
        <tbody>
          {keys.map((k) => (
            <tr key={k}>
              <td style={cell}>{prettyKey(k)}</td>
              <td style={cell}>{prettyValue(b[k])}</td>
              <td style={cell}>
                <strong>{prettyValue(a[k])}</strong>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  const data = (row.action === 'CREATE' ? row.after_data : row.before_data) || {};
  const keys = Object.keys(data).filter((k) => !HIDDEN_KEYS.includes(k));
  if (!keys.length) return <span className="muted">No details</span>;
  return (
    <table style={{ width: 'auto' }}>
      <tbody>
        {keys.map((k) => (
          <tr key={k}>
            <td style={{ ...cell, fontWeight: 600 }}>{prettyKey(k)}</td>
            <td style={cell}>{prettyValue(data[k])}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function AuditLogPage() {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [entityType, setEntityType] = useState('');
  const [action, setAction] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [open, setOpen] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const reqId = useRef(0);

  const load = useCallback(async () => {
    const id = ++reqId.current;
    setLoading(true);
    setError('');
    try {
      const data = await audit.list({
        page,
        pageSize: PAGE_SIZE,
        entityType: entityType.trim(),
        action,
        from,
        // "to" ki date poore din tak include ho, isliye agla din bhejo
        to: to ? new Date(new Date(to).getTime() + 86400000).toISOString().slice(0, 10) : '',
      });
      if (id !== reqId.current) return;
      setRows(data.rows);
      setTotal(data.total);
    } catch (e) {
      if (id === reqId.current) setError(e.message);
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, [page, entityType, action, from, to]);

  useEffect(() => {
    load();
  }, [load]);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const failed = Boolean(error) && rows.length === 0;
  const hasFilters = Boolean(entityType || action || from || to);
  const clearFilters = () => {
    setEntityType('');
    setAction('');
    setFrom('');
    setTo('');
    setPage(1);
  };
  const onFilter = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  const filterStyle = { width: 'auto' };

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Audit Log</h1>
          <p className="muted mono">{total} entries</p>
        </div>
        <div
          className="page-actions"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 8,
            alignItems: 'center',
            justifyContent: 'flex-end',
          }}
        >
          <input
            className="input"
            style={filterStyle}
            placeholder="Entity (user, grade…)"
            value={entityType}
            onChange={onFilter(setEntityType)}
          />
          <select
            className="input"
            style={filterStyle}
            value={action}
            onChange={onFilter(setAction)}
          >
            <option value="">All actions</option>
            <option value="CREATE">Create</option>
            <option value="UPDATE">Update</option>
            <option value="DELETE">Delete</option>
          </select>
          <input
            className="input"
            style={filterStyle}
            type="date"
            value={from}
            onChange={onFilter(setFrom)}
          />
          <input
            className="input"
            style={filterStyle}
            type="date"
            value={to}
            onChange={onFilter(setTo)}
          />
        </div>
      </div>

      {error && !failed && (
        <div className="alert" role="alert">
          {error}{' '}
          <button className="btn ghost" onClick={load}>
            Try again
          </button>
        </div>
      )}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Time</th>
              <th>Who</th>
              <th>Action</th>
              <th>Entity</th>
              <th>Item</th>
              <th className="actions-col" />
            </tr>
          </thead>
          <tbody>
            {loading && <TableSkeleton rows={6} cols={6} />}
            {!loading && failed && <TableError colSpan={6} message={error} onRetry={load} />}
            {!loading && !error && rows.length === 0 && (
              <TableEmpty
                colSpan={6}
                title={hasFilters ? 'No matching entries' : 'No activity yet'}
                message={
                  hasFilters
                    ? 'Try changing or clearing the filters.'
                    : 'Changes to users and masters will show up here.'
                }
                action={
                  hasFilters && (
                    <button className="btn ghost" onClick={clearFilters}>
                      Clear filters
                    </button>
                  )
                }
              />
            )}
            {!loading &&
              rows.map((r) => (
                <Fragment key={r.id}>
                  <tr>
                    <td className="mono">{formatTime(r.created_at)}</td>
                    <td>{r.actor_name ?? <span className="muted">Unknown</span>}</td>
                    <td>
                      <span className={ACTION_CLASS[r.action]}>{r.action}</span>
                    </td>
                    <td className="mono">{r.entity_type}</td>
                    <td>{r.entity_label ?? `#${r.entity_id}`}</td>
                    <td className="actions-col">
                      <button
                        className="btn ghost"
                        onClick={() => setOpen(open === r.id ? null : r.id)}
                      >
                        {open === r.id ? 'Hide' : 'Details'}
                      </button>
                    </td>
                  </tr>
                  {open === r.id && (
                    <tr>
                      <td colSpan={6}>
                        <Details row={r} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
          </tbody>
        </table>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'center',
          gap: 12,
          marginTop: 12,
        }}
      >
        <span className="muted mono">
          Page {page} of {pages}
        </span>
        <button
          className="btn ghost"
          disabled={page <= 1 || loading}
          onClick={() => setPage((p) => p - 1)}
        >
          Previous
        </button>
        <button
          className="btn ghost"
          disabled={page >= pages || loading}
          onClick={() => setPage((p) => p + 1)}
        >
          Next
        </button>
      </div>
    </section>
  );
}
