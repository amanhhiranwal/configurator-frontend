import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { configurator } from '../api.js';
import { suggestLayout } from '../lib/calc.js';
import { useAuth } from '../auth/AuthContext.jsx';

const Ctx = createContext(null);
export const useConfigurator = () => useContext(Ctx);

export const emptyCustomer = {
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  role_id: '',
  institution: '',
  school_domain: '',
  board_id: '',
  location: '',
  timeline_id: '',
  comments: '',
};

const initialState = (settings) => ({
  customer: { ...emptyCustomer },
  grades: [], // [{ grade_id, students, sections: [{ name, students }] }]
  modules: [], // [{ module_id, grade_ids, students_per_kit, kit_overrides: { [gradeId]: kits } }]
  labs: {
    rooms: Number(settings.default_rooms) || 2,
    students_per_room: Number(settings.default_students_per_room) || 100,
    workstations_per_room: Number(settings.default_workstations_per_room) || 15,
    assignments: [], // per room: [module_id]
    layoutKey: '',
  },
  faculty: {
    include: true,
    on_site: true,
    off_site: false,
    sessions: Number(settings.free_faculty_sessions) || 2,
    teachers: 0,
  },
  infrastructure: { include: null, rooms: {} }, // include: null = not asked yet
});

function loadDraft(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

export function ConfiguratorProvider({ children }) {
  const { user } = useAuth();
  const STORAGE_KEY = `configurator.draft.v2.u${user.id}`; // drafts are per signed-in user
  const [data, setData] = useState(null);
  const [state, setState] = useState(null);
  const [quote, setQuote] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    configurator
      .bootstrap()
      .then((d) => {
        setData(d);
        const saved = loadDraft(STORAGE_KEY);
        setState(saved?.customer ? saved : initialState(d.settings));
      })
      .catch((e) => setError(e.message));
  }, [STORAGE_KEY]);

  // Mutate a deep copy: patch((draft) => { draft.customer.email = '…' })
  const patch = useCallback((fn) => {
    setState((s) => {
      const draft = structuredClone(s);
      fn(draft);
      return draft;
    });
  }, []);

  const saveDraft = useCallback(() => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}, [state, STORAGE_KEY]);

const restoreDraft = useCallback(() => {
  if (!data) return;
  const saved = loadDraft(STORAGE_KEY);
  setState(saved?.customer ? saved : initialState(data.settings));
}, [data, STORAGE_KEY]);

  const reset = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setQuote(null);
    setState(initialState(data.settings));
  }, [data, STORAGE_KEY]);

  const maxPerRoom = Number(data?.settings.max_modules_per_room) || 2;
  const moduleIds = useMemo(
    () => (state ? state.modules.map((m) => m.module_id).sort((a, b) => a - b) : []),
    [state],
  );
  const minRooms = Math.max(1, Math.ceil(moduleIds.length / maxPerRoom));

  useEffect(() => {
    if (!state) return;
    const rooms = Math.max(state.labs.rooms, minRooms);
    const key = `${moduleIds.join(',')}|${rooms}`;
    if (rooms !== state.labs.rooms || key !== state.labs.layoutKey) {
      patch((d) => {
        d.labs.rooms = rooms;
        d.labs.layoutKey = key;
        d.labs.assignments = suggestLayout(moduleIds, rooms);
      });
    }
  }, [state, moduleIds, minRooms, patch]);

  const priceKey = useMemo(
    () => (state ? JSON.stringify({ ...state, customer: null }) : ''),
    [state],
  );
  useEffect(() => {
    if (!state) return undefined;
    const t = setTimeout(() => {
      configurator
        .estimate(state)
        .then(setQuote)
        .catch(() => {});
    }, 200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [priceKey]);

  const value = { data, state, quote, patch, reset, saveDraft, restoreDraft, error, minRooms, maxPerRoom };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
