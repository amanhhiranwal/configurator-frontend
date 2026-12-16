export default function Logo({ className = '' }) {
  return (
    <div className={`logo ${className}`.trim()} aria-label="Makerspace Masters">
      <span className="logo-word">MAKERSPACE</span>
      <span className="logo-sub">
        MASTERS<i className="dot r" /><i className="dot g" /><i className="dot b" />
      </span>
    </div>
  );
}
