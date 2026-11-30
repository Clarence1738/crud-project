/** The areas of the system. Each has its own accent so users can tell where they are. */
export type ModuleGroup =
  | 'Overview'
  | 'Farm setup'
  | 'Crops'
  | 'Livestock'
  | 'Resources'
  | 'Finance'
  | 'Information'
  | 'Administration';

export interface ModuleAccent {
  /** Text and icons on white (at least 4.5:1 contrast). */
  fg: string;
  /** Tinted background behind an accent icon or label. */
  soft: string;
  /** Icons on the dark sidebar. */
  onDark: string;
}

export const MODULE_ACCENTS: Record<ModuleGroup, ModuleAccent> = {
  Overview: { fg: '#166a4f', soft: '#e6f3ed', onDark: '#7fd4b4' },
  'Farm setup': { fg: '#7a5a2e', soft: '#f5eee2', onDark: '#dcc095' },
  Crops: { fg: '#2e7a3a', soft: '#e7f4e8', onDark: '#8fd69b' },
  Livestock: { fg: '#95600f', soft: '#fdf1dc', onDark: '#f2c46a' },
  Resources: { fg: '#2c64a0', soft: '#e7eff9', onDark: '#97bff0' },
  Finance: { fg: '#6a42ad', soft: '#f0eafa', onDark: '#c7aef3' },
  Information: { fg: '#0f6f7b', soft: '#e1f2f4', onDark: '#7fd0da' },
  Administration: { fg: '#55635d', soft: '#eef1ef', onDark: '#b9c6c0' },
};

export interface NavItem {
  group: ModuleGroup;
  label: string;
  icon: string;
  route: string;
  adminOnly?: boolean;
}

/** Sidebar order. Page badges, breadcrumbs and empty states look up the current page here. */
export const NAV_ITEMS: NavItem[] = [
  { group: 'Overview', label: 'Dashboard', icon: 'home', route: '/dashboard' },
  { group: 'Farm setup', label: 'Farms', icon: 'globe', route: '/farms' },
  { group: 'Farm setup', label: 'Fields', icon: 'map', route: '/fields' },
  { group: 'Crops', label: 'Crop seasons', icon: 'product', route: '/crops' },
  { group: 'Crops', label: 'Crop activities', icon: 'event', route: '/activities' },
  { group: 'Crops', label: 'Harvests', icon: 'box', route: '/harvests' },
  { group: 'Crops', label: 'Losses and incidents', icon: 'warning', route: '/incidents' },
  { group: 'Livestock', label: 'Livestock', icon: 'food', route: '/livestock' },
  { group: 'Livestock', label: 'Animal health', icon: 'favorites', route: '/health' },
  { group: 'Livestock', label: 'Breeding', icon: 'like', route: '/breeding' },
  { group: 'Livestock', label: 'Births', icon: 'add', route: '/births' },
  { group: 'Livestock', label: 'Production', icon: 'chart', route: '/production' },
  { group: 'Resources', label: 'Inventory', icon: 'box', route: '/inventory' },
  { group: 'Resources', label: 'Stock movements', icon: 'refresh', route: '/movements' },
  { group: 'Resources', label: 'Suppliers', icon: 'group', route: '/suppliers' },
  { group: 'Resources', label: 'Stock locations', icon: 'home', route: '/locations' },
  { group: 'Resources', label: 'Tasks', icon: 'checklist', route: '/tasks' },
  { group: 'Resources', label: 'Equipment', icon: 'toolbox', route: '/equipment' },
  { group: 'Resources', label: 'Maintenance', icon: 'preferences', route: '/maintenance' },
  { group: 'Finance', label: 'Finance', icon: 'money', route: '/finance' },
  { group: 'Information', label: 'Reports', icon: 'chart', route: '/reports' },
  { group: 'Information', label: 'Documents', icon: 'file', route: '/documents' },
  { group: 'Administration', label: 'Audit history', icon: 'clock', route: '/audit' },
  { group: 'Administration', label: 'Settings', icon: 'preferences', route: '/settings' },
  { group: 'Administration', label: 'System admin', icon: 'user', route: '/admin', adminOnly: true },
];

/** The nav item for a URL (query and fragment ignored); the dashboard when nothing matches. */
export function navItemFor(url: string): NavItem {
  const path = url.split(/[?#]/)[0];
  return NAV_ITEMS.find((item) => item.route === path) ?? NAV_ITEMS[0];
}
