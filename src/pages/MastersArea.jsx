import { useEffect, useState } from 'react';
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { api } from '../api.js';
import { groupForKey } from '../layout/navGroups.js';
import MasterPage from './MasterPage.jsx';

export default function MastersArea() {
  const [masters, setMasters] = useState(null);
  const [error, setError] = useState('');
  const key = useLocation().pathname.split('/')[2];

  useEffect(() => {
    api
      .meta()
      .then(setMasters)
      .catch((e) => setError(e.message));
  }, []);

  const group = groupForKey(key);
  const tabs =
    group && masters ? group.keys.map((k) => masters.find((m) => m.key === k)).filter(Boolean) : [];

  return (
    <section>
      {error && <div className="alert">Could not load masters: {error}</div>}
      {!masters && !error && <p className="muted">Loading…</p>}
      {masters && (
        <>
          {tabs.length > 1 && (
            <div className="tabs">
              {tabs.map((m) => (
                <NavLink
                  key={m.key}
                  to={`/masters/${m.key}`}
                  className={({ isActive }) => (isActive ? 'tab active' : 'tab')}
                >
                  {m.label}
                </NavLink>
              ))}
            </div>
          )}
          <Routes>
            <Route index element={<Navigate to="/masters/modules" replace />} />
            <Route path=":key" element={<MasterPage masters={masters} />} />
          </Routes>
        </>
      )}
    </section>
  );
}
