import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { configurator } from '../api.js';
import { timeAgo } from '../lib/format.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { IconArrowRight } from '../components/icons.jsx';
import { TableEmpty, TableError, TableSkeleton } from '../components/TableStates.jsx';

export const STATUS = {
  submitted: { label: 'Completed', cls: 'full' },
  shared: { label: 'Shared', cls: 'half' },
  draft: { label: 'Draft', cls: 'empty' },
};

export function StatusBadge({ status }) {
  const s = STATUS[status] ?? STATUS.submitted;
  return (
    <span className="status">
      <i
        className={`status-dot ${s.cls}`}
        style={{ width: 8, height: 8, padding: 0, flex: 'none', boxSizing: 'border-box' }}
      />
      {s.label}
    </span>
  );
}

const rowPath = (r) =>
  r.status === 'draft' ? `/configurator/customer?draft=${r.id}` : `/quotes/${r.id}`;

function RowActions({ row, onChanged }) {
  const { user, can } = useAuth();
  const [busy, setBusy] = useState(false);
  const isOwner = Number(row.created_by) === Number(user.id);
  if(!can('configurator:use')) return null;

  const run = async(action) => {
    setBusy(true);
    try{
      await action();
      onChanged();
    } catch (e) {
      window.alert(e.message);
    } finally {
      setBusy(false);
    }
  };
  const del = () => {
    if(window.confirm(`Delete ${row.reference}? This cannot be undone.`))
      run(() => configurator.remove(row.id));
  };

  return (
    <div className="row-gap">
      <button type="button" className="btn" disabled={busy}
        onClick={() => run(() => configurator.duplicate(row.id))}>
        Duplicate
      </button>
      {isOwner && (
        <>
          <button type="button" className="btn" disabled={busy}
            onClick={() => run(() => configurator.archive(row.id, !row.archived_at))}>
            {row.archived_at ? 'Restore' : 'Archive'}
          </button>
          <button type="button" className="btn danger" disabled={busy} onClick={del}>
            Delete
          </button>
        </>
      )}
    </div>
  );
}

export function ConfigurationsTable({ rows, seeAll, error, onRetry, onChanged }) {
  const navigate = useNavigate();
  const { can } = useAuth();
  const cols = (seeAll ? 7 : 6) + (onChanged ? 1 : 0);
  return (
    <div className="table-wrap">
      <table className="configs">
        <thead>
          <tr>
            <th>Configuration</th>
            <th>Institution</th>
            <th className="right">Students</th>
            <th>Modules</th>
            <th>Status</th>
            <th>Updated</th>
            {seeAll && <th>Created by</th>}
            {onChanged && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {!rows && !error && <TableSkeleton rows={4} cols={cols} />}
          {!rows && error && <TableError colSpan={cols} message={error} onRetry={onRetry} />}
          {rows?.length === 0 && (
            <TableEmpty
              colSpan={cols}
              title="No configurations yet"
              message={
                can('configurator:use')
                  ? 'Configure your first lab to see it here.'
                  : 'Saved configurations will show up here.'
              }
              action={
                can('configurator:use') && (
                  <Link className="btn primary" to="/configurator">
                    Configure a Lab
                  </Link>
                )
              }
            />
          )}
          {rows?.map((r) => (
            <tr key={r.id} className="clickable" onClick={() => navigate(rowPath(r))}>
              <td>
                <Link
                  to={rowPath(r)}
                  onClick={(e) => e.stopPropagation()}
                  className="cfg-name"
                >
                  {r.reference}
                </Link>
                <div className="muted small">
                  {r.first_name} {r.last_name}
                </div>
              </td>
              <td>{r.institution}</td>
              <td className="right mono">{r.total_students}</td>
              <td>{r.module_names?.join(', ') || <span className="muted">—</span>}</td>
              <td>
                <StatusBadge status={r.status} />
              </td>
              <td>{timeAgo(r.created_at)}</td>
              {seeAll && (
                <td className="small">{r.created_by_name ?? <span className="muted">—</span>}</td>
              )}
              {onChanged && (
                <td onClick={(e) => e.stopPropagation()}>
                  <RowActions row={r} onChanged={onChanged}/>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function QuotesPage() {
  const { can } = useAuth();
  const seeAll = can('configurations:read_all');
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const [archived, setArchived] = useState(false);
  
  const load = useCallback(() => {
    setError('');
    configurator
      .list(archived)
      .then(setRows)
      .catch((e) => setError(e.message));
  }, [archived]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>{seeAll ? 'All Configurations' : 'My Configurations'}</h1>
          <p className="muted">{rows ? `${rows.length} saved` : ' '}</p>
        </div>
        {can('configurator:use') && (
          <Link className="btn primary lg" to="/configurator">
            Configure a Lab <IconArrowRight width={16} height={16} />
          </Link>
        )}
      </div>
            <button
        type="button"
        className="btn"
        style={{ marginBottom: 12 }}
        onClick={() => {
          setRows(null);
          setArchived(!archived);
        }}
      >
        {archived ? 'Show active' : 'Show archived'}
      </button>
      <ConfigurationsTable
        rows={rows}
        seeAll={seeAll}
        error={error}
        onRetry={load}
        onChanged={load}
      />
    </section>
  );
}
