import { useConfigurator } from '../ConfiguratorContext.jsx';
import { ModuleThumb } from '../../components/ui.jsx';

export default function ModulesStep() {
  const { data, state, patch } = useConfigurator();
  const selectedFor = (moduleId) => state.modules.find((m) => m.module_id === moduleId);

  const setGrades = (mod, gradeIds) =>
    patch((d) => {
      const existing = d.modules.find((m) => m.module_id === mod.id);
      if (!gradeIds.length) {
        d.modules = d.modules.filter((m) => m.module_id !== mod.id);
      } else if (existing) {
        existing.grade_ids = gradeIds;
        Object.keys(existing.kit_overrides).forEach((k) => {
          if (!gradeIds.includes(Number(k))) delete existing.kit_overrides[k];
        });
      } else {
        d.modules.push({
          module_id: mod.id,
          grade_ids: gradeIds,
          students_per_kit:
            mod.recommended_students_per_kit || data.kitRatios[2]?.students_per_kit || 3,
          kit_overrides: {},
        });
      }
    });

  const toggleCell = (mod, gradeId) => {
    const cur = selectedFor(mod.id)?.grade_ids ?? [];
    setGrades(
      mod,
      cur.includes(gradeId)
        ? cur.filter((x) => x !== gradeId)
        : [...cur, gradeId].sort((a, b) => a - b),
    );
  };
  const toggleRow = (mod, on) => setGrades(mod, on ? [...mod.grade_ids] : []);

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Select modules</h1>
          <p className="muted">
            Tick the grades each module applies to. Greyed boxes are outside a module’s curated
            range.
          </p>
        </div>
        <div className="total-line">
          Selected Modules: <strong>{state.modules.length}</strong>
        </div>
      </div>

      <div className="table-wrap matrix-wrap">
        <table className="matrix">
          <thead>
            <tr>
              <th className="mono">GRADES</th>
              {data.grades.map((g) => (
                <th key={g.id} className="cell">
                  {g.grade_number}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.modules.map((mod) => {
              const sel = selectedFor(mod.id);
              return (
                <tr key={mod.id} className={sel ? 'selected' : ''}>
                  <td>
                    <label className="mod-cell">
                      <input
                        type="checkbox"
                        checked={!!sel}
                        disabled={!mod.grade_ids.length}
                        onChange={(e) => toggleRow(mod, e.target.checked)}
                        aria-label={`Select ${mod.name}`}
                      />
                      <ModuleThumb module={mod} size={44} />
                      <span className="mod-name">{mod.name}</span>
                    </label>
                  </td>
                  {data.grades.map((g) => {
                    const allowed = mod.grade_ids.includes(g.id);
                    return (
                      <td key={g.id} className="cell">
                        <input
                          type="checkbox"
                          disabled={!allowed}
                          checked={!!sel?.grade_ids.includes(g.id)}
                          onChange={() => toggleCell(mod, g.id)}
                          aria-label={`${mod.name} ${g.name}`}
                        />
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
