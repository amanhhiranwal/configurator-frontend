import { useConfigurator } from '../ConfiguratorContext.jsx';
import { CheckRow } from '../../components/ui.jsx';
import { inr, pad2 } from '../../lib/format.js';
import OuterWallStep from './OuterWallStep.jsx';
import ThemeDoorStep from './ThemeDoorStep.jsx';
import InternalThemeStep from './InternalThemeStep.jsx';

// One screen per lab-configuration master (Outer Wall / Theme Door / Internal Theme), one block per room.
export default function InfraStep({ item }) {
  const { state, patch } = useConfigurator();
  const { labs } = state;
  if (item.code === 'outer_wall') return <OuterWallStep item={item} />;
  if (item.code === 'theme_door') return <ThemeDoorStep item={item} />;
  if (item.code === 'internal_theme') return <InternalThemeStep item={item} />;

  const toggle = (room, on) =>
    patch((d) => {
      d.infrastructure.rooms[room] ??= {};
      d.infrastructure.rooms[room][item.code] = on;
    });

  return (
    <section>
      <h1>Lab configuration</h1>
      <p className="muted">{item.name} — choose the rooms that should include it.</p>

      {labs.assignments.map((_, room) => (
        <div key={room} className="room-block">
          <div className="room-sub mono">
            Room {pad2(room + 1)} · {labs.students_per_room} students · {labs.workstations_per_room}{' '}
            workstations
          </div>
          <div className="card">
            <CheckRow
              checked={!!state.infrastructure.rooms[room]?.[item.code]}
              onChange={(v) => toggle(room, v)}
              title={`Include ${item.name.toLowerCase()}`}
              description={item.description}
              right={item.price ? inr(item.price) : 'Price on request'}
            />
          </div>
        </div>
      ))}
    </section>
  );
}
