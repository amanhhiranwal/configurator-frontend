import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api.js';
import MasterForm from '../components/MasterForm.jsx';
import { useAuth } from '../auth/AuthContext.jsx';
import { TableEmpty, TableError, TableSkeleton } from '../components/TableStates.jsx';

const PAGE_SIZE = 10;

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

export default function MasterPage(props) {
  const { key } = useParams();
  return <MasterPageInner key={key} masterKey={key} {...props} />;
}

function MasterPageInner({ masters, masterKey }) {
  const canWrite = useAuth().can('masters:write');
  const master = masters.find((m) => m.key === masterKey);

  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [refs, setRefs] = useState({}); // other masters needed by link fields
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState(null);
  const [dir, setDir] = useState('asc');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null);
  const reqId = useRef(0);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    if (!master || !master.links.length) return;
    Promise.all(master.links.map((l) => api.list(l.ref)))
      .then((refData) =>
        setRefs(Object.fromEntries(master.links.map((l, i) => [l.ref, refData[i]]))),
      )
      .catch((e) => setError(e.message));
  }, [master]);

  const load = useCallback(async () => {
    if (!master) return;
    const id = ++reqId.current;
    setLoading(true);
    setError('');
    try {
      const data = await api.listPage(master.key, {
        search,
        sort,
        dir,
        page,
        pageSize: PAGE_SIZE,
      });
      if (id !== reqId.current) return;
      setRows(data.rows);
      setTotal(data.total);
      if (data.page !== page) setPage(data.page);
    } catch (e) {
      if (id === reqId.current) setError(e.message);
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, [master, search, sort, dir, page]);

  useEffect(() => {
    load();
  }, [load]);

  const columns = useMemo(() => master?.fields.filter((f) => !f.hideInTable) ?? [], [master]);

  if (!master) return <p>Unknown master.</p>;

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const failed = Boolean(error) && rows.length === 0;

  const toggleSort = (name) => {
    if (sort === name) setDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSort(name);
      setDir('asc');
    }
    setPage(1);
  };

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

  const colSpan = columns.length + master.links.length + 1;

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>{master.label}</h1>
          <p className="muted mono">{total} records</p>
        </div>
        <div className="page-actions">
          <input
            className="input search"
            placeholder="Search…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          {canWrite && (
            <button className="btn primary" onClick={() => setEditing({})}>
              + Add {master.singular.toLowerCase()}
            </button>
          )}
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
              {columns.map((c) => (
                <th
                  key={c.name}
                  onClick={() => toggleSort(c.name)}
                  style={{ cursor: 'pointer', userSelect: 'none' }}
                  aria-sort={
                    sort === c.name ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'
                  }
                >
                  {c.label}
                  {sort === c.name ? (dir === 'asc' ? ' ▲' : ' ▼') : ''}
                </th>
              ))}
              {master.links.map((l) => (
                <th key={l.name}>{l.label}</th>
              ))}
              <th className="actions-col" />
            </tr>
          </thead>
          <tbody>
            {loading && <TableSkeleton rows={5} cols={colSpan} />}
            {!loading && failed && <TableError colSpan={colSpan} message={error} onRetry={load} />}
            {!loading &&
              !error &&
              rows.length === 0 &&
              (search ? (
                <TableEmpty
                  colSpan={colSpan}
                  title={`No results for “${search}”`}
                  message="Try a different keyword."
                  action={
                    <button className="btn ghost" onClick={() => setSearchInput('')}>
                      Clear search
                    </button>
                  }
                />
              ) : (
                <TableEmpty
                  colSpan={colSpan}
                  title={`No ${master.label.toLowerCase()} yet`}
                  message={
                    canWrite
                      ? `Add your first ${master.singular.toLowerCase()} to get started.`
                      : 'Nothing to show here yet.'
                  }
                  action={
                    canWrite && (
                      <button className="btn primary" onClick={() => setEditing({})}>
                        + Add {master.singular.toLowerCase()}
                      </button>
                    )
                  }
                />
              ))}
            {!loading &&
              rows.map((row) => (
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
