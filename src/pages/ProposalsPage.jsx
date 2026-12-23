import { useEffect, useState, useCallback } from 'react';
import { proposals } from '../api.js';
import { inr } from '../lib/format.js';
import { TableEmpty, TableError, TableSkeleton } from '../components/TableStates.jsx';

const STATUS = {
  draft: { label: 'Draft', cls: 'empty' },
  sent: { label: 'Sent', cls: 'half' },
  approved: { label: 'Approved', cls: 'full' },
};

const formatDate = (value) => {
  const d = new Date(value);
  return `${d.getDate()} ${d.toLocaleString('en-US', { month: 'short' })} ${d.getFullYear()}`;
};

export function ProposalsTable({ rows, error, onRetry }) {
  return (
    <div className="table-wrap">
      <table className="configs">
        <thead>
          <tr>
            <th>Institution</th>
            <th className="right">Amount</th>
            <th>Status</th>
            <th>Date</th>
          </tr>
        </thead>
        <tbody>
          {!rows && !error && <TableSkeleton rows={3} cols={4} />}
          {!rows && error && <TableError colSpan={4} message={error} onRetry={onRetry} />}
          {rows?.length === 0 && (
            <TableEmpty
              colSpan={4}
              title="No proposals yet"
              message="Generate a proposal from a configuration to see it here."
            />
          )}
          {rows?.map((p) => {
            const s = STATUS[p.status] ?? STATUS.draft;
            return (
              <tr key={p.id}>
                <td>{p.institution}</td>
                <td className="right mono" style={{ fontSize: 'inherit' }}>
                  {inr(Number(p.amount))}
                </td>
                <td>
                  <span className="status">
                    <i
                      className={`status-dot ${s.cls}`}
                      style={{
                        width: 8,
                        height: 8,
                        padding: 0,
                        flex: 'none',
                        boxSizing: 'border-box',
                      }}
                    />
                    {s.label}
                  </span>
                </td>
                <td>{formatDate(p.created_at)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function ProposalsPage() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    proposals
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
          <h1>Proposals</h1>
          <p className="muted">
            {rows ? `${rows.length} proposal${rows.length === 1 ? '' : 's'}` : ' '}
          </p>
        </div>
      </div>
      <ProposalsTable rows={rows} error={error} onRetry={load} />
    </section>
  );
}
