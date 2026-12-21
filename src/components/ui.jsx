import { useId } from 'react';
import { assetUrl } from '../assetUrl.js';

export function Field({ label, error, hint, children, required }) {
  return (
    <label className={error ? 'field has-error' : 'field'}>
      <span className="label">
        {label}
        {required && ' *'}
      </span>
      {children}
      {hint && <span className="hint">{hint}</span>}
      {error && <span className="error">{error}</span>}
    </label>
  );
}

export function Stepper({ value, onChange, min = 0, max = 9999, label }) {
  const v = Number(value) || 0;
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button
        type="button"
        className="btn"
        onClick={() => onChange(Math.max(min, v - 1))}
        disabled={v <= min}
        aria-label="Decrease"
      >
        −
      </button>
      <input
        className="input"
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={(e) =>
          onChange(
            e.target.value === ''
              ? ''
              : Math.min(max, Math.max(min, Math.floor(Number(e.target.value)))),
          )
        }
      />
      <button
        type="button"
        className="btn"
        onClick={() => onChange(Math.min(max, v + 1))}
        disabled={v >= max}
        aria-label="Increase"
      >
        +
      </button>
    </div>
  );
}

export function CheckRow({ checked, onChange, title, description, right, disabled }) {
  const id = useId();
  return (
    <label
      htmlFor={id}
      className={`check-row${checked ? ' on' : ''}${disabled ? ' disabled' : ''}`}
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="check-row-text">
        <span className="check-row-title">{title}</span>
        {description && <span className="check-row-desc">{description}</span>}
      </span>
      {right && <span className="check-row-right mono">{right}</span>}
    </label>
  );
}

export function ModuleThumb({ module, size = 56 }) {
  const initials = module.name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const hue = [...module.name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
  return module.image_url ? (
    <img className="thumb" src={assetUrl(module.image_url)} alt="" style={{ width: size, height: size }} />
  ) : (
    <span
      className="thumb"
      style={{
        width: size,
        height: size,
        background: `hsl(${hue} 35% 85%)`,
        color: `hsl(${hue} 40% 28%)`,
      }}
    >
      {initials}
    </span>
  );
}

export function Alert({ children }) {
  return children ? <div className="alert">{children}</div> : null;
}
