import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import Logo from '../components/Logo.jsx';
import {
  IconBell,
  IconCube,
  IconDashboard,
  IconFolder,
  IconGear,
  IconLogout,
  IconUsers,
  IconWand,
} from '../components/icons.jsx';
import { MASTER_GROUPS, groupForKey } from './navGroups.js';

const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('') || '?';

function useTitle(seeAll) {
  const { pathname } = useLocation();
  const configs = seeAll ? 'All Configurations' : 'My Configurations';
  if (pathname.startsWith('/dashboard')) return { title: 'Dashboard', trail: ['Dashboard'] };
  if (pathname.startsWith('/quotes/'))
    return { title: 'Configuration', trail: [configs, 'Details'] };
  if (pathname.startsWith('/quotes')) return { title: configs, trail: [configs] };
  if (pathname.startsWith('/users')) return { title: 'Users', trail: ['Users'] };
  if (pathname.startsWith('/masters')) {
    const group = groupForKey(pathname.split('/')[2]) ?? MASTER_GROUPS[0];
    return { title: group.label, trail: [group.label] };
  }
  return { title: 'Workspace', trail: [] };
}

export default function AppShell() {
  const { user, can, logout } = useAuth();
  const seeAll = can('configurations:read_all');
  const { title, trail } = useTitle(seeAll);
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => !menuRef.current?.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  const link = ({ isActive }) => (isActive ? 'side-link active' : 'side-link');
  const masterIcons = { modules: <IconCube />, kits: <IconWand />, settings: <IconGear /> };
  const activeGroup = pathname.startsWith('/masters')
    ? (groupForKey(pathname.split('/')[2]) ?? MASTER_GROUPS[0]).id
    : null;

  return (
    <div className="app">
      <aside className="app-side">
        <Logo />
        <nav className="side-nav">
          <NavLink to="/dashboard" className={link}>
            <IconDashboard />
            <span>Dashboard</span>
          </NavLink>
          <NavLink to="/quotes" className={link}>
            <IconFolder />
            <span>{seeAll ? 'All Configurations' : 'My Configurations'}</span>
          </NavLink>
          {can('masters:read') &&
            MASTER_GROUPS.map((g) => (
              <NavLink
                key={g.id}
                to={g.to}
                className={() => (activeGroup === g.id ? 'side-link active' : 'side-link')}
              >
                {masterIcons[g.id]}
                <span>{g.label}</span>
              </NavLink>
            ))}
          {can('users:manage') && (
            <NavLink to="/users" className={link}>
              <IconUsers />
              <span>Users</span>
            </NavLink>
          )}
        </nav>
      </aside>

      <div className="app-main">
        <header className="app-head">
          <div>
            <div className="app-title">{title}</div>
            <div className="crumbs">Workspace{trail.map((t) => ` / ${t}`).join('')}</div>
          </div>
          <div className="head-right">
            <button
              type="button"
              className="icon-btn"
              aria-label="Notifications"
              title="No new notifications"
            >
              <IconBell />
            </button>
            <div className="menu-wrap" ref={menuRef}>
              <button
                type="button"
                className="avatar"
                aria-label="Account menu"
                aria-expanded={open}
                onClick={() => setOpen((o) => !o)}
              >
                {initials(user.name)}
              </button>
              {open && (
                <div className="menu" role="menu">
                  <div className="menu-user">
                    <strong>{user.name}</strong>
                    <span className="muted small">{user.email}</span>
                    <span className="role-badge">{user.user_type}</span>
                  </div>
                  <button type="button" className="menu-item" role="menuitem" onClick={logout}>
                    <IconLogout /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
