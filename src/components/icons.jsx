// Small stroke icon set (24px grid, 1.5 stroke) used by the shell and wizard.
const base = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};
const icon = (children) => {
  const Icon = (props) => (
    <svg {...base} {...props}>
      {children}
    </svg>
  );
  return Icon;
};

export const IconDashboard = icon(
  <>
    <rect x="3.5" y="3.5" width="7" height="9" rx="1" />
    <rect x="13.5" y="3.5" width="7" height="5" rx="1" />
    <rect x="13.5" y="11.5" width="7" height="9" rx="1" />
    <rect x="3.5" y="15.5" width="7" height="5" rx="1" />
  </>,
);
export const IconFolder = icon(
  <path d="M3.5 6.5a1 1 0 0 1 1-1h4.2l2 2.2h8.8a1 1 0 0 1 1 1v9.3a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1z" />,
);
export const IconProposal = icon(
  <>
    <path d="M3.5 5.5h13.5v13H5.5a2 2 0 0 1-2-2z" />
    <path d="M17 9h3.5v7.5a2 2 0 0 1-3.5 1.3" />
    <path d="M6.5 8.5h3.5V12H6.5zM12.5 9h1.5M12.5 12h1.5M6.5 15.5H14" />
  </>,
);
export const IconCube = icon(
  <>
    <path d="M12 3 4 7.5v9L12 21l8-4.5v-9z" />
    <path d="M4 7.5 12 12l8-4.5M12 12v9" />
  </>,
);
export const IconWand = icon(
  <>
    <path d="m4 20 11-11" />
    <path d="m13 5 1-2 1 2 2 1-2 1-1 2-1-2-2-1zM18 13l.7-1.4.7 1.4 1.4.7-1.4.7-.7 1.4-.7-1.4-1.4-.7z" />
  </>,
);
export const IconGear = icon(
  <>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8" />
  </>,
);
export const IconUsers = icon(
  <>
    <circle cx="9" cy="8" r="3.2" />
    <path d="M3 19c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" />
    <path d="M16 5.2a3.2 3.2 0 0 1 0 5.6M18 14c1.8.7 3 2.3 3 5" />
  </>,
);
export const IconBell = icon(
  <>
    <path d="M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 1.5h-15z" />
    <path d="M10 20.5a2 2 0 0 0 4 0" />
  </>,
);
export const IconPlus = icon(<path d="M12 5v14M5 12h14" />);
export const IconMinus = icon(<path d="M5 12h14" />);
export const IconArrowRight = icon(<path d="M4 12h16m-6-6 6 6-6 6" />);
export const IconArrowLeft = icon(<path d="M20 12H4m6-6-6 6 6 6" />);
export const IconCheck = icon(<path d="m5 12.5 4.5 4.5L19 7.5" />);
export const IconLogout = icon(
  <>
    <path d="M10 4H5.5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1H10" />
    <path d="M15 8l4 4-4 4M19 12H9" />
  </>,
);
export const IconChevronDown = icon(<path d="m6 9 6 6 6-6" />);
export const IconChevronRight = icon(<path d="m9 6 6 6-6 6" />);
