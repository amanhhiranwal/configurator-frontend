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

export function ConfigurationsTable({ rows, seeAll, error, onRetry }) {
  const navigate = useNavigate();
  const { can } = useAuth();
  const cols = seeAll ? 7 : 6;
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

  const load = useCallback(() => {
    setError('');
    configurator
      .list()
      .then(setRows)
      .catch((e) => setError(e.message));
  }, []);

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
      <ConfigurationsTable rows={rows} seeAll={seeAll} error={error} onRetry={load} />
    </section>
  );
}
