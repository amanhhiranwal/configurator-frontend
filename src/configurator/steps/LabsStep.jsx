import { useConfigurator } from '../ConfiguratorContext.jsx';
import { CheckRow, ModuleThumb, Stepper } from '../../components/ui.jsx';
import { IconPlus } from '../../components/icons.jsx';

export default function LabsStep() {
  const { data, state, patch, minRooms, maxPerRoom } = useConfigurator();
  const { labs } = state;
  const selected = state.modules.map((m) => data.modules.find((x) => x.id === m.module_id));

  const toggle = (room, moduleId, on) =>
    patch((d) => {
      const ids = d.labs.assignments[room];
      d.labs.assignments[room] = on ? [...ids, moduleId] : ids.filter((x) => x !== moduleId);
    });
  const setNum = (key) => (e) =>
    patch((d) => {
      d.labs[key] = e.target.value;
    });

  return (
    <section>
      <h1>Labs</h1>
      <p className="muted">
        Each module can have one or more labs. Choose which modules go in each room; every lab is
        configured independently.
      </p>

      <div className="card pad alloc">
        <div>
          <strong>Rooms allocated for Makerspace:</strong>
          <div className="muted small">
            *Since you selected {selected.length} module{selected.length === 1 ? '' : 's'}, at least{' '}
            {minRooms} room{minRooms === 1 ? ' is' : 's are'} required ({maxPerRoom} modules per
            room max)
          </div>
        </div>
        <Stepper
          label="Rooms"
          value={labs.rooms}
          min={minRooms}
          max={20}
          onChange={(v) =>
            patch((d) => {
              d.labs.rooms = v === '' ? minRooms : v;
            })
          }
        />
      </div>

      <div className="grid-2 tight">
        <label className="card pad alloc">
          <strong>Students per room:</strong>
          <input
            className="input num"
            type="number"
            min="1"
            value={labs.students_per_room}
            onChange={setNum('students_per_room')}
          /> 
        </label>
        <label className="card pad alloc">
          <strong>Workstations:</strong>
          <input
            className="input num"
            type="number"
            min="1"
            value={labs.workstations_per_room}
            onChange={setNum('workstations_per_room')}
          />
        </label>
      </div>

      <div className="sub-heading">Suggestive layouts:</div>
      {labs.assignments.map((ids, room) => (
        <div key={room} className="card room-card">
          <div className="row-between room-head">
            <strong>Room {room + 1}</strong>
            <span className="muted small">
              {ids.length} Module{ids.length === 1 ? '' : 's'} Selected
            </span>
          </div>
          <div className="room-body">
            <div className="room-thumbs">
              {ids.map((id, i) => (
                <div key={id} className="room-thumb">
                  {i > 0 && (
                    <span className="plus">
                      <IconPlus width={14} height={14} />
                    </span>
                  )}
                  <ModuleThumb module={data.modules.find((m) => m.id === id)} size={128} />
                </div>
              ))}
              {!ids.length && <span className="muted small">No modules in this room yet</span>}
            </div>
            <div className="room-modules">
              <div className="small manage">Manage Modules:</div>
              {selected.map((mod) => {
                const on = ids.includes(mod.id);
                return (
                  <CheckRow
                    key={mod.id}
                    checked={on}
                    disabled={!on && ids.length >= maxPerRoom}
                    onChange={(v) => toggle(room, mod.id, v)}
                    title={mod.name}
                  />
                );
              })}
            </div>
          </div>
        </div>
      ))}
    </section>
  );
}
