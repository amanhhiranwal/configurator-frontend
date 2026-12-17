import { useConfigurator } from '../ConfiguratorContext.jsx';
import { CheckRow, Stepper } from '../../components/ui.jsx';
import { inr } from '../../lib/format.js';

export default function FacultyStep() {
  const { data, state, patch, quote } = useConfigurator();
  const f = state.faculty;
  const free = Number(data.settings.free_faculty_sessions) || 0;
  const onSite = data.trainingModes.find((t) => t.code === 'on_site');
  const offSite = data.trainingModes.find((t) => t.code === 'off_site');
  const set = (fn) => patch((d) => fn(d.faculty));

  const extra = Math.max(0, (Number(f.sessions) || 0) - free);
  const extraCost = onSite ? extra * Number(onSite.price) * state.modules.length : 0;

  return (
    <section>
      <h1>Faculty</h1>
      <p className="muted">Teacher training for the selected modules.</p>

      <div className="card">
        <CheckRow
          checked={f.include}
          onChange={(v) =>
            set((x) => {
              x.include = v;
            })
          }
          title="Include faculty training"
          description="Certified faculty training for your teachers on each selected module."
        />
      </div>

      {f.include && (
        <>
          <div className="section-label">TRAINING MODE</div>
          <div className="card">
            {[onSite, offSite].filter(Boolean).map((t) => (
              <CheckRow
                key={t.code}
                checked={t.code === 'on_site' ? f.on_site : f.off_site}
                onChange={(v) =>
                  set((x) => {
                    x[t.code] = v;
                  })
                }
                title={t.name}
                description={t.description}
                right={`${inr(t.price)} / ${t.price_unit}`}
              />
            ))}
          </div>
          <p className="muted small">
            Note: Upto {free} faculty training sessions are included in the cost.
          </p>

          <div className="section-label">TEACHERS TRAINING</div>
          <div className="card train-table">
            <div className="train-head">
              <span />
              <span>
                {f.on_site && f.off_site
                  ? 'SESSIONS / TEACHERS'
                  : f.on_site
                    ? 'SESSIONS'
                    : 'TEACHERS'}
              </span>
              <span className="right">TRAINING COST</span>
            </div>
            {!f.on_site && !f.off_site && (
              <div className="train-row muted">Pick a training mode above.</div>
            )}
            {f.on_site && (
              <div className="train-row">
                <div>
                  <strong>ON-SITE TRAINING</strong>
                  <div className="muted small">
                    {state.modules.length} module{state.modules.length === 1 ? '' : 's'} ·{' '}
                    {inr(onSite.price)} flat per module
                  </div>
                </div>
                <Stepper
                  label="Sessions"
                  value={f.sessions}
                  min={1}
                  max={20}
                  onChange={(v) =>
                    set((x) => {
                      x.sessions = v === '' ? 1 : v;
                    })
                  }
                />
                <div className="right">
                  <div className="strong-num">{extra ? inr(extraCost) : '₹0'}</div>
                  <div className="muted small">
                    {extra
                      ? `${extra} extra session${extra > 1 ? 's' : ''} beyond the included ${free}`
                      : 'Included in the cost.'}
                  </div>
                  <div className="muted small">
                    Flat fee {inr(Number(onSite.price) * state.modules.length)} is already in the
                    estimate.
                  </div>
                </div>
              </div>
            )}
            {f.off_site && (
              <div className="train-row">
                <div>
                  <strong>OFF-SITE TRAINING</strong>
                  <div className="muted small">{inr(offSite.price)} per teacher</div>
                </div>
                <input
                  className="input num"
                  aria-label="Teachers"
                  type="number"
                  min="0"
                  value={f.teachers}
                  onChange={(e) =>
                    set((x) => {
                      x.teachers =
                        e.target.value === ''
                          ? ''
                          : Math.max(0, Math.floor(Number(e.target.value)));
                    })
                  }
                />
                <div className="right">
                  <div className="strong-num">{inr(quote?.faculty_offsite?.amount)}</div>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
