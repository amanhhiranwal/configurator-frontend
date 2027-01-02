import { useState } from 'react';
import { useConfigurator } from '../ConfiguratorContext.jsx';
import { studentsForGrade, totalStudents } from '../../lib/calc.js';
import { IconMinus, IconPlus } from '../../components/icons.jsx';

const SECTION_NAMES = 'ABCDEFGHIJ';

function GradePicker({ grades, taken, onClose, onAdd }) {
  const [picked, setPicked] = useState([]);
  const toggle = (id) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  return (
    <div className="modal-backdrop center" onMouseDown={onClose}>
      <div
        className="modal grade-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="grade-modal-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <h2 id="grade-modal-title">Select Grade To Add</h2>
        <p className="muted">You can select the grade from below.</p>
        <div className="grade-chips">
          {grades.map((g) => (
            <button
              key={g.id}
              type="button"
              className={picked.includes(g.id) ? 'grade-chip on' : 'grade-chip'}
              disabled={taken.has(g.id)}
              aria-pressed={picked.includes(g.id)}
              aria-label={g.name}
              onClick={() => toggle(g.id)}
            >
              {g.grade_number}
            </button>
          ))}
        </div>
        <div className="modal-actions">
          <button
            type="button"
            className="btn primary lg"
            disabled={!picked.length}
            onClick={() => onAdd(picked)}
          >
            Add &amp; Proceed
          </button>
        </div>
      </div>
    </div>
  );
}

export default function StudentsStep() {
  const { data, state, patch } = useConfigurator();
  const [adding, setAdding] = useState(false);
  const [collapsed, setCollapsed] = useState(() => new Set());

  const gradeOf = (id) => data.grades.find((g) => g.id === id);
  const rows = [...state.grades].sort(
    (a, b) => gradeOf(a.grade_id).grade_number - gradeOf(b.grade_id).grade_number,
  );
  const taken = new Set(state.grades.map((g) => g.grade_id));
  const gradeName = (id) => gradeOf(id).name;

  const update = (gradeId, fn) => patch((d) => fn(d.grades.find((g) => g.grade_id === gradeId)));
  const intOrEmpty = (v) => (v === '' ? '' : Math.max(0, Math.floor(Number(v)) || 0));
  const toggleCollapsed = (id) =>
    setCollapsed((c) => {
      const n = new Set(c);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const addGrades = (ids) => {
    patch((d) => {
      ids.forEach((id) => d.grades.push({ grade_id: id, students: '', sections: [] }));
    });
    setAdding(false);
  };
  const removeGrade = (id) =>
    patch((d) => {
      d.grades = d.grades.filter((g) => g.grade_id !== id);
      // a removed grade can no longer be part of a module's selection
      d.modules.forEach((m) => {
        m.grade_ids = m.grade_ids.filter((x) => x !== id);
      });
      d.modules = d.modules.filter((m) => m.grade_ids.length);
    });

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Grades &amp; students</h1>
          <p className="muted">Grade 1 to Grade 12. Select the grades you need.</p>
        </div>
        <button
          type="button"
          className="btn primary lg"
          disabled={taken.size >= data.grades.length}
          onClick={() => setAdding(true)}
        >
          <IconPlus width={16} height={16} /> Add Grade
        </button>
      </div>

      <div className="total-line">
        Total Students: <strong>{totalStudents(state.grades)}</strong>
      </div>

      {rows.length === 0 && <div className="empty">No grades yet — use “Add Grade”.</div>}

      {rows.map((g) => {
        const sectioned = g.sections.length > 0;
        const isOpen = !collapsed.has(g.grade_id);
        const addSection = () =>
          update(g.grade_id, (x) => {
            x.sections.push({ name: SECTION_NAMES[x.sections.length], students: '' });
          });
        const removeSection = (i) =>
          update(g.grade_id, (x) => {
            x.sections.splice(i, 1);
            x.sections.forEach((s, j) => {
              s.name = SECTION_NAMES[j]; 
            });
            if (!x.sections.length) x.students = '';
          });

        return (
          <div key={g.grade_id} className="grade-card">
            <div className="grade-row">
              <div className="grade-left">
                <button
                  type="button"
                  className="collapse"
                  disabled={!sectioned}
                  aria-label={isOpen ? 'Collapse sections' : 'Expand sections'}
                  onClick={() => toggleCollapsed(g.grade_id)}
                >
                  {isOpen || !sectioned ? (
                    <IconMinus width={18} height={18} />
                  ) : (
                    <IconPlus width={18} height={18} />
                  )}
                </button>
                <strong className="grade-name">{gradeName(g.grade_id)}</strong>
              </div>
              <div className="grade-controls">
                <input
                  className="input num"
                  type="number"
                  min="0"
                  placeholder="00"
                  aria-label={`${gradeName(g.grade_id)} students`}
                  disabled={sectioned}
                  value={sectioned ? studentsForGrade(g) : g.students}
                  onChange={(e) =>
                    update(g.grade_id, (x) => {
                      x.students = intOrEmpty(e.target.value);
                    })
                  }
                />
                {!sectioned ? (
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() =>
                      update(g.grade_id, (x) => {
                        x.sections = [{ name: 'A', students: x.students || '' }];
                      })
                    }
                  >
                    <IconPlus width={16} height={16} /> Add Section Wise
                  </button>
                ) : (
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => toggleCollapsed(g.grade_id)}
                  >
                    {isOpen ? (
                      <IconMinus width={16} height={16} />
                    ) : (
                      <IconPlus width={16} height={16} />
                    )}{' '}
                    {isOpen ? 'Hide Sections' : 'Show Sections'}
                  </button>
                )}
                <button
                  type="button"
                  className="btn ghost danger"
                  aria-label={`Remove ${gradeName(g.grade_id)}`}
                  onClick={() => removeGrade(g.grade_id)}
                >
                  ✕
                </button>
              </div>
            </div>

            {sectioned && isOpen && (
              <div className="sections-panel">
                <div className="sections-head">
                  <span className="muted">Students per section</span>
                  {g.sections.length < SECTION_NAMES.length && (
                    <button type="button" className="link-btn" onClick={addSection}>
                      <IconPlus width={16} height={16} /> Add Section Wise
                    </button>
                  )}
                </div>
                <div className="section-cols">
                  {g.sections.map((s, i) => (
                    <div key={i} className="section-col">
                      <div className="section-col-head">
                        <span className="mono">{s.name}:</span>
                        <button
                          type="button"
                          className="section-x"
                          aria-label={`Remove section ${s.name}`}
                          onClick={() => removeSection(i)}
                        >
                          ✕
                        </button>
                      </div>
                      <input
                        className="input num"
                        type="number"
                        min="0"
                        placeholder="00"
                        aria-label={`Section ${s.name} students`}
                        value={s.students}
                        onChange={(e) =>
                          update(g.grade_id, (x) => {
                            x.sections[i].students = intOrEmpty(e.target.value);
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })}

      {adding && (
        <GradePicker
          grades={data.grades}
          taken={taken}
          onClose={() => setAdding(false)}
          onAdd={addGrades}
        />
      )}
    </section>
  );
}
