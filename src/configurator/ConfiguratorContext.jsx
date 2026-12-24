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

export function ConfiguratorProvider({ children }) {
    const { user } = useAuth();
  const [data, setData] = useState(null);
  const [state, setState] = useState(null);
  const [draftId, setDraftId] = useState(null);
  const [quote, setQuote] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    configurator
      .bootstrap()
      .then(setData)
      .catch((e) => setError(e.message));
  }, [user.id]);

  // Mutate a deep copy: patch((draft) => { draft.customer.email = '…' })
  const patch = useCallback((fn) => {
    setState((s) => {
      const draft = structuredClone(s);
      fn(draft);
      return draft;
    });
  }, []);

    // id ho to draft resume, warna bilkul naya
  const open = useCallback(
    async (id) => {
      setState(null);
      setQuote(null);
      setError('');
      setDraftId(id ? Number(id) : null);
      try {
        const next = id ? (await configurator.getDraft(id)).state : initialState(data.settings);
        setState(next);
        return next;
      } catch (e) {
        setError(e.message);
        return null;
      }
    },
    [data],
  );

  const saveDraft = useCallback(
    async (screen) => {
      const body = { ...state, screen };
      try {
        let id = draftId;
        if (id) await configurator.updateDraft(id, body);
        else {
          id = (await configurator.createDraft(body)).id;
          setDraftId(id);
        }
        return id;
      } catch (e) {
        console.error('Draft save failed:', e.status, e.message, e);
        return null;
      }
    },
    [draftId, state],
  );

  // Final submit ke baad draft row hata do, taaki list mein sirf Completed rahe
  const finishDraft = useCallback(async () => {
    if (draftId) await configurator.deleteDraft(draftId).catch(() => {});
    setDraftId(null);
  }, [draftId]);

  const reset = useCallback(() => {
    setDraftId(null);
    setQuote(null);
    setState(initialState(data.settings));
  }, [data]);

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

  const value = { data, state, quote, patch, reset, open, saveDraft, finishDraft, error, minRooms, maxPerRoom };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
