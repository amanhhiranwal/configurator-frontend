import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { notifications } from '../api.js';

const panel = {
  position: 'absolute', right: 0, top: 'calc(100% + 8px)', zIndex: 50,
  width: 320, maxWidth: '90vw', maxHeight: 400, overflowY: 'auto',
  background: '#fff', color: '#111', border: '1px solid #e5e7eb',
  borderRadius: 8, boxShadow: '0 10px 25px rgba(0,0,0,.12)', textAlign: 'left',
};
const row = {
  display: 'block', width: '100%', padding: '12px 16px', border: 0,
  borderTop: '1px solid #e5e7eb', textAlign: 'left', cursor: 'pointer', fontSize: 14,
};

export default function NotificationBell({ children }) {
  const [data, setData] = useState({ items: [], unread: 0 });
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const load = useCallback(async () => {
    try {
      setData(await notifications.list());
    } catch { /* retry */ }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [load]);

  const markRead = async (id) => {
    try {
      await notifications.markRead(id);
      await load();
    } catch { /* retry */ }
  };

  const openItem = (n) => {
    markRead(n.id);
    setOpen(false);
    if (n.link) navigate(n.link);
  };

  return (
    <div style={{ position: 'relative' }}>
      <button
        type="button"
        className="icon-btn"
        aria-label="Notifications"
        title={data.unread ? `${data.unread} new notifications` : 'No new notifications'}
        onClick={() => setOpen((o) => !o)}
        style={{ position: 'relative' }}
      >
        {children}
        {data.unread > 0 && (
          <span style={{ position: 'absolute', top: -4, right: -4, minWidth: 16, height: 16,
            padding: '0 4px', borderRadius: 8, background: '#ef4444', color: '#fff',
            fontSize: 10, lineHeight: '16px' }}>
            {data.unread > 9 ? '9+' : data.unread}
          </span>
        )}
      </button>

      {open && (
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 40 }} onClick={() => setOpen(false)} />
          <div style={panel}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 16px' }}>
              <strong style={{ fontSize: 14 }}>Notifications</strong>
              {data.unread > 0 && (
                <button type="button" onClick={() => markRead()}
                  style={{ border: 0, background: 'none', color: '#2563eb', cursor: 'pointer', fontSize: 12 }}>
                  Mark all read
                </button>
              )}
            </div>
            {data.items.length === 0 && (
              <div style={{ ...row, cursor: 'default', color: '#6b7280' }}>No notifications yet</div>
            )}
            {data.items.map((n) => (
              <button key={n.id} type="button" onClick={() => openItem(n)}
                style={{ ...row, background: n.read_at ? '#fff' : '#eff6ff' }}>
                {n.message}
                <div style={{ fontSize: 12, color: '#6b7280' }}>
                  {new Date(n.created_at).toLocaleString()}
                </div>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}