import { useCallback, useEffect, useMemo, useState } from 'react';
import { users as usersApi } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { Alert } from '../components/ui.jsx';
import UserForm from '../components/UserForm.jsx';
import { dateTime } from '../lib/format.js';
import { TableEmpty, TableError, TableSkeleton } from '../components/TableStates.jsx';

export default function UsersPage() {
  const { user: me, refresh } = useAuth();
  const [rows, setRows] = useState(null);
  const [types, setTypes] = useState([]);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(undefined); // undefined = closed, null = new, object = edit

  const load = useCallback(async () => {
    try {
      const [list, t] = await Promise.all([usersApi.list(), usersApi.types()]);
      setRows(list);
      setTypes(t);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const failed = !rows && Boolean(error);
  const retry = () => {
    setError('');
    load();
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!rows || !q) return rows;
    return rows.filter((r) =>
      [r.name, r.email, r.user_type].some((v) => v.toLowerCase().includes(q)),
    );
  }, [rows, search]);

  const act = async (fn) => {
    setError('');
    try {
      await fn();
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  const toggleActive = (u) => act(() => usersApi.update(u.id, { is_active: !u.is_active }));
  const sendReset = (u) => {
    if (!window.confirm(`Send a password reset link to ${u.email}?`)) return;
    return act(async () => {
      await usersApi.sendReset(u.id);
      window.alert(`Reset link sent to ${u.email}`);
    });
  };
  const remove = (u) => {
    if (
      !window.confirm(
        `Delete ${u.name} (${u.email})? Their saved quotes stay, but lose their owner. This cannot be undone.`,
      )
    )
      return;
    return act(() => usersApi.remove(u.id));
  };

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Users</h1>
          <p className="muted mono">{rows ? `${rows.length} users` : ''}</p>
        </div>
        <div className="page-actions">
          <input
            className="input search"
            placeholder="Search…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button type="button" className="btn primary" onClick={() => setEditing(null)}>
            + Add user
          </button>
        </div>
      </div>

      <Alert>{failed ? '' : error}</Alert>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>User type</th>
              <th>Status</th>
              <th>Last sign-in</th>
              <th className="actions-col" />
            </tr>
          </thead>
          <tbody>
            {!rows && !error && <TableSkeleton rows={5} cols={6} />}
            {failed && <TableError colSpan={6} message={error} onRetry={retry} />}
            {filtered?.length === 0 && (
              <TableEmpty
                colSpan={6}
                title={search ? `No users match “${search}”` : 'No users yet'}
                message={search ? 'Try a different keyword.' : 'Add a user to get started.'}
                action={
                  search ? (
                    <button type="button" className="btn ghost" onClick={() => setSearch('')}>
                      Clear search
                    </button>
                  ) : (
                    <button type="button" className="btn primary" onClick={() => setEditing(null)}>
                      + Add user
                    </button>
                  )
                }
              />
            )}
            {filtered?.map((u) => {
              const isSelf = u.id === me.id;
              return (
                <tr key={u.id}>
                  <td>
                    {u.name}
                    {isSelf && <span className="muted small"> (you)</span>}
                  </td>
                  <td>{u.email}</td>
                  <td>
                    <span className="role-badge">{u.user_type}</span>
                  </td>
                  <td>
                    <span className={u.is_active ? 'badge on' : 'badge off'}>
                      {u.is_active ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td className="muted small">
                    {u.last_login_at ? dateTime(u.last_login_at) : 'Never'}
                  </td>
                  <td className="actions-col">
                    <button type="button" className="btn ghost" onClick={() => setEditing(u)}>
                      Edit
                    </button>
                    {!isSelf && (
                      <>
                        <button type="button" className="btn ghost" onClick={() => toggleActive(u)}>
                          {u.is_active ? 'Disable' : 'Enable'}
                        </button>
                        {u.is_active && (
                          <button type="button" className="btn ghost" onClick={() => sendReset(u)}>
                            Reset link
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn ghost danger"
                          onClick={() => remove(u)}
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {editing !== undefined && (
        <UserForm
          row={editing}
          types={types}
          isSelf={editing?.id === me.id}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            if (editing?.id === me.id) refresh();
            setEditing(undefined);
            load();
          }}
        />
      )}
    </section>
  );
}
