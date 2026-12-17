import logoSrc from '../assets/logo.png';

export default function Logo({ className = '' }) {
  return <img src={logoSrc} alt="Makerspace Masters" className={`logo ${className}`.trim()} />;
}
