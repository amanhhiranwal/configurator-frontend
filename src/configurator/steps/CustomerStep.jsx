import { useConfigurator } from '../ConfiguratorContext.jsx';
import { Field } from '../../components/ui.jsx';

export default function CustomerStep({ fieldErrors = {} }) {
  const { data, state, patch } = useConfigurator();
  const c = state.customer;
  const set = (name) => (e) =>
    patch((d) => {
      d.customer[name] = e.target.value;
    });
  const input = (name, props = {}) => (
    <input className="input" value={c[name]} onChange={set(name)} {...props} />
  );
  const select = (name, options) => (
    <select
      className="input"
      value={c[name]}
      onChange={(e) =>
        patch((d) => {
          d.customer[name] = e.target.value ? Number(e.target.value) : '';
        })
      }
    >
      <option value="">Select…</option>
      {options.map((o) => (
        <option key={o.id} value={o.id}>
          {o.name}
        </option>
      ))}
    </select>
  );

  return (
    <section>
      <h1>Customer details</h1>
      <p className="muted">Tell us about you and your institution.</p>

      <div className="section-label">PERSONAL DETAILS</div>
      <div className="grid-2">
        <Field label="First name" required error={fieldErrors.first_name}>
          {input('first_name')}
        </Field>
        <Field label="Last name">{input('last_name')}</Field>
        <Field label="Email address" required error={fieldErrors.email}>
          {input('email', { type: 'email' })}
        </Field>
        <Field label="Phone number">
          {input('phone', { type: 'tel', placeholder: '+91 98100 00000' })}
        </Field>
        <Field label="Your role">{select('role_id', data.roles)}</Field>
      </div>

      <div className="section-label">INSTITUTION</div>
      <div className="grid-2">
        <Field label="Institution / organization name" required error={fieldErrors.institution}>
          {input('institution')}
        </Field>
        <Field label="School domain">{input('school_domain', { placeholder: 'school.edu' })}</Field>
        <Field label="Board">{select('board_id', data.boards)}</Field>
        <Field label="Location">{input('location')}</Field>
      </div>

      {/* <div className="section-label">REQUIREMENTS</div>
      <div className="grid-2">
        <Field label="Timeline to implement">{select('timeline_id', data.timelines)}</Field>
      </div> */}
      <Field label="Additional comments / requirements">
        <textarea className="input" rows={4} value={c.comments} onChange={set('comments')} />
      </Field>
    </section>
  );
}
