import { useState } from 'react';
import { useConfigurator } from '../ConfiguratorContext.jsx';
import { IconChevronDown, IconChevronRight } from '../../components/icons.jsx';
import { studentsForGrade } from '../../lib/calc.js';
import { inr } from '../../lib/format.js';

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function Collapsible({ title, meta, amount, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="card rv-group">
      <button type="button" className="rv-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="rv-title">
          {open ? (
            <IconChevronDown width={16} height={16} />
          ) : (
            <IconChevronRight width={16} height={16} />
          )}
          <strong>{title}</strong>
          {meta && <span className="muted small">{meta}</span>}
        </span>
        {amount !== undefined && <strong className="mono">{amount}</strong>}
      </button>
      {open && <div className="rv-body">{children}</div>}
    </div>
  );
}

export default function ReviewStep({ goTo }) {
  const { data, state, quote, patch } = useConfigurator();
  const c = state.customer;
  const gradeNo = (id) => data.grades.find((g) => g.id === id).grade_number;
  const studentsIn = (entry) =>
    entry.grade_ids.reduce(
      (n, gid) => n + studentsForGrade(state.grades.find((g) => g.grade_id === gid) || {}),
      0,
    );
  const contact = [`${c.first_name} ${c.last_name}`.trim(), c.email, c.phone]
    .filter(Boolean)
    .join(' · ');

  return (
    <section>
      <h1 className="sr-only">Review</h1>

      <div className="card rv-summary">
        <div className="row-between rv-top">
          <div>
            <strong className="rv-inst">{c.institution}</strong>
            <div className="muted small">{contact}</div>
          </div>
          <button type="button" className="btn" onClick={() => goTo('customer')}>
            Edit customer
          </button>
        </div>
        <div className="rv-stats">
          <div>
            <div className="muted small">Students</div>
            <div className="rv-num">{quote?.total_students ?? 0}</div>
          </div>
          <div>
            <div className="muted small">Modules</div>
            <div className="rv-num">{quote?.total_modules ?? 0}</div>
          </div>
          <div>
            <div className="muted small">Labs</div>
            <div className="rv-num">{quote?.total_labs ?? 0}</div>
          </div>
          <div>
            <div className="muted small">Estimated investment</div>
            <div className="rv-num">{inr(quote?.total)}</div>
          </div>
        </div>
      </div>

      {quote?.modules.map((m, i) => {
        const entry = state.modules.find((x) => x.module_id === m.module_id);
        return (
          <Collapsible
            key={m.module_id}
            defaultOpen={i === 0}
            title={m.name}
            meta={plural(m.lines.length, 'Lab')}
            amount={m.price_missing ? 'Price not set' : inr(m.amount)}
          >
            <div className="rv-line muted small">
              Grades {entry.grade_ids.map(gradeNo).join(', ')} ·{' '}
              {plural(studentsIn(entry), 'student')} · 1 kit per {entry.students_per_kit} student
              {entry.students_per_kit === 1 ? '' : 's'}
            </div>
            {m.lines.map((l) => (
              <div key={l.room} className="rv-line">
                <span>
                  {m.name} Lab {String(l.room).padStart(2, '0')}{' '}
                  <span className="muted small">
                    · Room {l.room} · {plural(l.kits, 'kit')}
                  </span>
                </span>
                <span className="mono">{m.price_missing ? 'Price not set' : inr(l.amount)}</span>
              </div>
            ))}
            {m.faculty_amount > 0 && (
              <div className="rv-line">
                <span>
                  Faculty training <span className="muted small">· on-site</span>
                </span>
                <span className="mono">{inr(m.faculty_amount)}</span>
              </div>
            )}
            <div className="rv-actions">
              <button type="button" className="btn sm" onClick={() => goTo('ratio')}>
                Edit kit ratio
              </button>
              <button type="button" className="btn sm" onClick={() => goTo('labs')}>
                Edit labs &amp; students
              </button>
            </div>
          </Collapsible>
        );
      })}

      <Collapsible
        title="Faculty training"
        meta={
          !state.faculty.include
            ? 'Not included'
            : [state.faculty.on_site && 'On-site', state.faculty.off_site && 'Off-site']
                .filter(Boolean)
                .join(' + ')
        }
        amount={
          state.faculty.include && state.faculty.off_site
            ? inr(quote?.faculty_offsite?.amount)
            : undefined
        }
      >
        {state.faculty.include ? (
          <>
            {state.faculty.on_site && (
              <div className="rv-line">
                <span>On-site training</span>
                <span className="muted">
                  {plural(Number(state.faculty.sessions) || 0, 'session')}
                </span>
              </div>
            )}
            {state.faculty.off_site && (
              <div className="rv-line">
                <span>Off-site training</span>
                <span className="muted">
                  {plural(Number(state.faculty.teachers) || 0, 'teacher')}
                </span>
              </div>
            )}
          </>
        ) : (
          <div className="rv-line muted">Faculty training is not included.</div>
        )}
        <div className="rv-actions">
          <button type="button" className="btn sm" onClick={() => goTo('faculty')}>
            Edit faculty
          </button>
        </div>
      </Collapsible>

      <Collapsible
        title="Lab configuration"
        meta={state.infrastructure.include ? undefined : 'Not required'}
        amount={state.infrastructure.include ? inr(quote?.infrastructure.amount) : undefined}
      >
        {state.infrastructure.include ? (
          quote?.infrastructure.lines.length ? (
            quote.infrastructure.lines.map((l) => (
              <div key={`${l.room}-${l.code}`} className="rv-line">
                <span>
                  Room {l.room} · {l.label}
                </span>
                <span className="mono">{l.amount ? inr(l.amount) : 'On request'}</span>
              </div>
            ))
          ) : (
            <div className="rv-line muted">No items selected.</div>
          )
        ) : (
          <div className="rv-line muted">Infrastructure theme is not included.</div>
        )}
        <div className="rv-actions">
          {state.infrastructure.include ? (
            <button
              type="button"
              className="btn sm"
              onClick={() => goTo(`infra-${data.labItems[0].code}`)}
            >
              Edit lab configuration
            </button>
          ) : (
            <button
              type="button"
              className="btn sm"
              onClick={() => {
                patch((d) => {
                  d.infrastructure.include = true;
                });
                goTo(`infra-${data.labItems[0].code}`);
              }}
            >
              Add infrastructure theme
            </button>
          )}
        </div>
      </Collapsible>
    </section>
  );
}
