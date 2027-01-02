import { useState } from 'react';
import { useConfigurator } from '../ConfiguratorContext.jsx';
import { ModuleThumb } from '../../components/ui.jsx';
import { defaultKits, studentsForGrade } from '../../lib/calc.js';
import { IconChevronDown } from '../../components/icons.jsx';

function ModuleRatioCard({ entry }) {
  const { data, state, patch } = useConfigurator();
  const [open, setOpen] = useState(false);
  const mod = data.modules.find((m) => m.id === entry.module_id);
  const gradeName = (id) => data.grades.find((g) => g.id === id);
  const students = (gid) => studentsForGrade(state.grades.find((g) => g.grade_id === gid) || {});

  const kitsFor = (gid) => {
    const o = entry.kit_overrides[gid];
    return o !== undefined && o !== '' ? o : defaultKits(students(gid), entry.students_per_kit);
  };
  const totalKits = entry.grade_ids.reduce((s, gid) => s + Number(kitsFor(gid) || 0), 0);
  const edit = (fn) => patch((d) => fn(d.modules.find((m) => m.module_id === entry.module_id)));

  return (
    <div className="card ratio-card">
      <div className="ratio-head">
        <ModuleThumb module={mod} size={64} />
        <div className="ratio-title">
          <span className="mod-title">{mod.name.toUpperCase()}</span>
          <span className="muted small">
            {' '}
            · Grade {entry.grade_ids.map((id) => gradeName(id).grade_number).join(', ')}
          </span>
        </div>
        {mod.kit_unit_price === null && <span className="warn small">Kit price not set</span>}
      </div>

      <div className="ratio-body">
        <div className="muted small ratio-label">
          Students per kit - applies to all grades of this module
        </div>
        <div className="ratio-options">
          {data.kitRatios.map((r) => {
            const recommended = r.students_per_kit === mod.recommended_students_per_kit;
            return (
              <button
                key={r.id}
                type="button"
                className={
                  entry.students_per_kit === r.students_per_kit ? 'ratio-chip on' : 'ratio-chip'
                }
                onClick={() =>
                  edit((m) => {
                    m.students_per_kit = r.students_per_kit;
                    m.kit_overrides = {};
                  })
                }
              >
                {r.label}
                {recommended && <span className="rec">(Recommended)</span>}
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        className="kits-toggle"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
      >
        <span>Kits by grade</span>
        <span className="kits-meta">
          <span className="muted small mono">{totalKits} kits / lab</span>
          <IconChevronDown width={18} height={18} className={open ? 'flip' : ''} />
        </span>
      </button>
      {open && (
        <table className="kits-table">
          <thead>
            <tr>
              <th>Grade</th>
              <th>Students</th>
              <th>Kits</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {entry.grade_ids.map((gid) => {
              const overridden =
                entry.kit_overrides[gid] !== undefined && entry.kit_overrides[gid] !== '';
              return (
                <tr key={gid}>
                  <td>{gradeName(gid).name}</td>
                  <td className="mono">{students(gid)}</td>
                  <td>
                    <input
                      className="input num"
                      type="number"
                      min="0"
                      value={kitsFor(gid)}
                      onChange={(e) =>
                        edit((m) => {
                          m.kit_overrides[gid] =
                            e.target.value === ''
                              ? ''
                              : Math.max(0, Math.floor(Number(e.target.value)));
                        })
                      }
                    />
                  </td>
                  <td>
                    {overridden && (
                      <button
                        type="button"
                        className="btn ghost"
                        onClick={() =>
                          edit((m) => {
                            delete m.kit_overrides[gid];
                          })
                        }
                      >
                        Reset
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default function RatioStep() {
  const { state } = useConfigurator();
  return (
    <section>
      <h1>Kit Ratio</h1>
      <p className="muted">
        Choose how many students work with one kit. Kit quantities follow the ratio, and you can
        fine-tune them. Amount for kits is calculated on the next step.
      </p>
      {state.modules.map((m) => (
        <ModuleRatioCard key={m.module_id} entry={m} />
      ))}
    </section>
  );
}
