import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api.js';
import MasterForm from '../components/MasterForm.jsx';
import { useAuth } from '../auth/AuthContext.jsx';

function formatCell(field, value) {
  if (value === null || value === undefined || value === '')
    return <span className="muted">—</span>;
  if (field.type === 'boolean')
    return (
      <span className={value ? 'badge on' : 'badge off'}>{value ? 'Active' : 'Inactive'}</span>
    );
  if (field.type === 'select') return field.options.find((o) => o.value === value)?.label ?? value;
  return String(value);
}

export default function MasterPage({ masters }) {
  const { key } = useParams();
  const canWrite = useAuth().can('masters:write');
  const master = masters.find((m) => m.key === key);

  const [rows, setRows] = useState([]);
  const [refs, setRefs] = useState({}); // other masters needed by link fields
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null); // null | {} (new) | row

  const load = useCallback(async () => {
    if (!master) return;
    setLoading(true);
    setError('');
    try {
      const [data, ...refData] = await Promise.all([
        api.list(master.key),
        ...master.links.map((l) => api.list(l.ref)),
      ]);
      setRows(data);
      setRefs(Object.fromEntries(master.links.map((l, i) => [l.ref, refData[i]])));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [master]);

  useEffect(() => {
    setSearch('');
    setEditing(null);
    load();
  }, [load]);

  const columns = useMemo(() => master?.fields.filter((f) => !f.hideInTable) ?? [], [master]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      columns.some((c) =>
        String(r[c.name] ?? '')
          .toLowerCase()
          .includes(q),
      ),
    );
  }, [rows, columns, search]);

  if (!master) return <p>Unknown master.</p>;

  const handleDelete = async (row) => {
    if (!window.confirm(`Delete "${row[master.displayField]}"? This cannot be undone.`)) return;
    try {
      await api.remove(master.key, row.id);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const linkLabel = (link, ids) => {
    const options = refs[link.ref] ?? [];
    const target = masters.find((m) => m.key === link.ref);
    const labels = ids
      .map((id) => options.find((o) => o.id === id)?.[target.displayField])
      .filter(Boolean);
    return labels.length ? (
      labels.map((l) => l.replace(/^Grade /, '')).join(', ')
    ) : (
      <span className="muted">—</span>
    );
  };

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>{master.label}</h1>
          <p className="muted mono">{rows.length} records</p>
        </div>
        <div className="page-actions">
          <input
            className="input search"
            placeholder="Search…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {canWrite && (
            <button className="btn primary" onClick={() => setEditing({})}>
              + Add {master.singular.toLowerCase()}
            </button>
          )}
        </div>
      </div>

      {error && <div className="alert">{error}</div>}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.name}>{c.label}</th>
              ))}
              {master.links.map((l) => (
                <th key={l.name}>{l.label}</th>
              ))}
              <th className="actions-col" />
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={columns.length + master.links.length + 1} className="muted">
                  Loading…
                </td>
              </tr>
            )}
            {!loading && filtered.length === 0 && (
              <tr>
                <td colSpan={columns.length + master.links.length + 1} className="muted">
                  No records.
                </td>
              </tr>
            )}
            {!loading &&
              filtered.map((row) => (
                <tr key={row.id}>
                  {columns.map((c) => (
                    <td key={c.name}>{formatCell(c, row[c.name])}</td>
                  ))}
                  {master.links.map((l) => (
                    <td key={l.name} className="mono">
                      {linkLabel(l, row[l.name] ?? [])}
                    </td>
                  ))}
                  <td className="actions-col">
                    {canWrite && (
                      <>
                        <button className="btn ghost" onClick={() => setEditing(row)}>
                          Edit
                        </button>
                        <button className="btn ghost danger" onClick={() => handleDelete(row)}>
                          Delete
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <MasterForm
          master={master}
          masters={masters}
          refs={refs}
          row={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}
    </section>
  );
}
