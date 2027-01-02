import logoSrc from '../assets/Logo.png';

export default function Logo({ className = '' }) {
  return <img src={logoSrc} alt="Makerspace Masters" className={`logo ${className}`.trim()} />;
}
