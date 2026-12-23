// The Figma sidebar has three admin entries; the nine masters are grouped under them.
export const MASTER_GROUPS = [
  { id: 'modules', label: 'Modules', to: '/masters/modules', keys: ['modules'] },
  {
    id: 'kits',
    label: 'Kits & Components',
    to: '/masters/kit_ratios',
    keys: ['kit_ratios', 'lab_config_items', 'training_modes', 'finishes'],
  },
  {
    id: 'settings',
    label: 'Settings',
    to: '/masters/settings',
    keys: ['settings', 'grades', 'roles', 'boards', 'timelines'],
  },
];

export const groupForKey = (key) => MASTER_GROUPS.find((g) => g.keys.includes(key));
