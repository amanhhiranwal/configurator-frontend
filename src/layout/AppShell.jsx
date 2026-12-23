import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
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
  IconProposal,
} from '../components/icons.jsx';
import { MASTER_GROUPS, groupForKey } from './navGroups.js';
import ChangePasswordModal from '../components/ChangePasswordModal.jsx';
import NotificationBell from './NotificationBell.jsx';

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
  if (pathname.startsWith('/proposals')) return { title: 'Proposals', trail: ['Proposals'] };
  if (pathname.startsWith('/quotes')) return { title: configs, trail: [configs] };
  if (pathname.startsWith('/users')) return { title: 'Users', trail: ['Users'] };
  if (pathname.startsWith('/users')) return { title: 'Users', trail: ['Users'] };
  if (pathname.startsWith('/audit-log')) return { title: 'Audit Log', trail: ['Audit Log'] };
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
  const navigate = useNavigate();
  const [pwOpen, setPwOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  useEffect(() => {
    setOpen(false);
    setNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!navOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && setNavOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [navOpen]);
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
      {navOpen && <div className="side-backdrop" onClick={() => setNavOpen(false)} />}
      <aside className={navOpen ? 'app-side open' : 'app-side'}>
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
          {can('proposals:read_own') && (
            <NavLink to="/proposals" className={link}>
              <IconProposal />
              <span>Proposal</span>
            </NavLink>
          )}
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
          {can('audit:read') && (
            <NavLink to="/audit-log" className={link}>
              <IconFolder />
              <span>Audit Log</span>
            </NavLink>
          )}
        </nav>
      </aside>

      <div className="app-main">
        <header className="app-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="button"
              className="menu-btn"
              aria-label="Open menu"
              aria-expanded={navOpen}
              onClick={() => setNavOpen(true)}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <div>
              <div className="app-title">{title}</div>
              <div className="crumbs">Workspace{trail.map((t) => ` / ${t}`).join('')}</div>
            </div>
          </div>
          <div className="head-right">
            <NotificationBell>
              <IconBell />
            </NotificationBell>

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
                  <button
                    type="button"
                    className="menu-item"
                    role="menuitem"
                    onClick={() => {
                      setOpen(false);
                      setPwOpen(true);
                    }}
                  >
                    <IconGear /> Change password
                  </button>
                  <button
                    type="button"
                    className="menu-item"
                    role="menuitem"
                    onClick={handleLogout}
                  >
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
      {pwOpen && <ChangePasswordModal onClose={() => setPwOpen(false)} />}
    </div>
  );
}
