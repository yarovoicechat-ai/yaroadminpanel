
export const STORE_AND_OPS_RESTRICTED_ROLES = [
  'admin',
  'superadmin',
  'superAdmin',
  'super-admin',
  'customersupport',
  'customerSupport',
  'cs',
  'bd',
  'bdleader',
  'bdLeader',
  'bd-leader',
  'agency',
  'seller',
  'coinseller',
  'coinSeller',
];

export const STORE_AND_OPS_RESTRICTED_ROUTES = [
  '/rooms',
  '/store',
  '/store/distribute',
  '/gifts',
  '/plans/recharge',
  '/plans/beans',
  '/plans/svip',
  '/king-of-kings',
  '/vip-svip',
  '/identity-vip-studio',
  '/referrals',
  '/users',
  '/bd-agency-access',
  '/messages/system',
  '/messages/activity',
  '/verification',
];
export interface RoleDefinition {
  name: string;
  allowedRoutes: string[];
  allowedModules: string[];
  allowedActions: string[];
}

const SUPER_ADMIN_DENIED_ROUTES = [
  '/users',
  '/super-admins',
  '/country-managers',
  '/state-managers',
  '/operators',
  '/official-id-powers',
  '/bans',
  '/bans/id',
  '/bans/device',
  '/bans/users',
  '/bans/history',
  '/avatar-requests',
  '/bios',
  '/host-management',
  '/withdrawals',
  '/sellers',
  '/recharges',
  '/recharges/user',
  '/recharges/seller',
  '/recharges/history',
  '/finance',
];

const ADMIN_DENIED_ROUTES = [
  '/users',
  '/super-admins',
  '/country-managers',
  '/state-managers',
  '/operators',
  '/admins',
  '/admins/create',
  '/admins/request',
  '/official-id-powers',
  '/bans',
  '/bans/id',
  '/bans/device',
  '/bans/users',
  '/bans/history',
  '/avatar-requests',
  '/bios',
  '/host-management',
  '/withdrawals',
  '/sellers',
  '/recharges',
  '/recharges/user',
  '/recharges/seller',
  '/recharges/history',
  '/finance',
];

const OPERATOR_DENIED_ROUTES = [
  '/store',
  '/store/*',
  '/gifts',
  '/gifts/*',
  '/plans/recharge',
  '/plans/beans',
  '/plans/svip',
  '/king-of-kings',
  '/vip-svip',
  '/identity-vip-studio',
  '/operators',
  '/organization',
  '/events',
  '/settings',
  '/security',
  '/ai',
  '/analytics/live-map',
  '/health',
  '/owner',
  '/finance/ledger',
  '/compliance',
  '/logs',
  '/api-center',
  '/sellers',
  '/deletions',
  '/kyc',
  '/withdrawals',
  '/moderation',
];

const countryManagerPermissions: RoleDefinition = {
  name: 'Country Manager',
  allowedRoutes: [
    '/dashboard',
    '/profile',
    '/team',
    '/employees',
    '/state-managers',
    '/state-managers/create',
    '/state-managers/request',
    '/super-admins',
    '/super-admins/create',
    '/super-admins/request',
    '/admins',
    '/admins/create',
    '/admins/request',
    '/bd-leaders',
    '/bd-leaders/create',
    '/bd-leaders/request',
    '/bds',
    '/bds/create',
    '/bds/request',
    '/agencies',
    '/agencies/create',
    '/agencies/request',
    '/hosts',
    '/hosts/create',
    '/hosts/request',
    '/customer-support',
    '/customer-support/create',
    '/customer-support/request',
    '/recruitment',
    '/requests',
    '/referrals/links',
    '/bans',
    '/bans/id',
    '/bans/device',
    '/bans/users',
    '/bans/history',
    '/official-id-powers',
  ],
  allowedModules: [
    'dashboard',
    'team',
    'employees',
    'recruitment',
    'requests',
    'stateManagers',
    'superAdmins',
    'admins',
    'bdLeaders',
    'bds',
    'agencies',
    'hosts',
    'customerSupport',
    'referrals',
    'Referrals',
  ],
  allowedActions: ['view', 'read', 'create', 'update', 'approve', 'reject', 'list'],
};

const stateManagerPermissions: RoleDefinition = {
  name: 'State Manager',
  allowedRoutes: [
    '/dashboard',
    '/profile',
    '/team',
    '/employees',
    '/super-admins',
    '/super-admins/create',
    '/super-admins/request',
    '/admins',
    '/admins/create',
    '/admins/request',
    '/bd-leaders',
    '/bd-leaders/create',
    '/bd-leaders/request',
    '/bds',
    '/bds/create',
    '/bds/request',
    '/agencies',
    '/agencies/create',
    '/agencies/request',
    '/hosts',
    '/hosts/create',
    '/hosts/request',
    '/customer-support',
    '/customer-support/create',
    '/customer-support/request',
    '/recruitment',
    '/requests',
    '/referrals/links',
  ],
  allowedModules: [
    'dashboard',
    'team',
    'employees',
    'recruitment',
    'requests',
    'superAdmins',
    'admins',
    'bdLeaders',
    'bds',
    'agencies',
    'hosts',
    'customerSupport',
    'referrals',
    'Referrals',
  ],
  allowedActions: ['view', 'read', 'create', 'update', 'approve', 'reject', 'list'],
};

export const ROLE_PERMISSION_MATRIX: Record<string, RoleDefinition> = {
  countryManager: countryManagerPermissions,
  'country-manager': countryManagerPermissions,
  stateManager: stateManagerPermissions,
  'state-manager': stateManagerPermissions,
  owner: {
    name: 'Owner',
    allowedRoutes: ['*'],
    allowedModules: ['*'],
    allowedActions: ['*'],
  },

  superAdmin: {
    name: 'Super Admin',
    allowedRoutes: [
      '/dashboard',
      '/app-releases',
      '/screen-security',
      '/admins',
      '/admins/create',
      '/admins/request',
      '/bd-leaders',
      '/bd-leaders/create',
      '/bd-leaders/request',
      '/bds',
      '/bds/create',
      '/bds/request',
      '/agencies',
      '/agencies/create',
      '/agencies/request',
      '/hosts',
      '/hosts/create',
      '/hosts/request',
      '/customer-support',
      '/customer-support/create',
      '/customer-support/request',
      '/recharges',
      '/recharges/user',
      '/recharges/seller',
      '/recharges/history',
      '/reports',
      '/help-support',
      '/referrals',
      '/referrals/links',
      '/profile',
      '/rooms',
      '/store',
      '/store/unique-id-levels',
      '/store/unique-ids',
      '/users/unique-ids',
      '/bd-agency-access',
      '/store/unique-ids/users',
      '/store/distribute',
      '/store/frames',
      '/store/entries',
      '/store/entry',
      '/frames',
      '/entries',
      '/vip',
      '/vip-svip',
      '/identity-vip-studio',
      '/plans/recharge',
      '/plans/beans',
      '/plans/svip',
      '/king-of-kings',
      '/levels',
      '/host-levels',
      '/family',
      '/cp',
      '/gifts',
      '/gifts/*',
    ],
    allowedModules: [
      'Dashboard',
      'Users',
      'Finance',
      'Reports',
      'Settings',
      'Admin',
      'Agency',
      'Host',
      'CustomerSupport',
      'HelpSupport',
      'Referrals',
      'Profile',
      'Store',
      'Gifts',
    ],
    allowedActions: ['*'],
  },

  admin: {
    name: 'Admin',
    allowedRoutes: [
      '/dashboard',
      '/app-releases',
      '/screen-security',
      '/bd-leaders',
      '/bd-leaders/create',
      '/bd-leaders/request',
      '/bds',
      '/bds/create',
      '/bds/request',
      '/agencies',
      '/agencies/create',
      '/agencies/request',
      '/hosts',
      '/hosts/create',
      '/hosts/request',
      '/customer-support',
      '/customer-support/create',
      '/customer-support/request',
      '/recharges',
      '/recharges/user',
      '/recharges/seller',
      '/recharges/history',
      '/reports',
      '/verification/requests',
      '/help-support',
      '/referrals',
      '/referrals/links',
      '/profile',
      '/rooms',
      '/store',
      '/store/unique-id-levels',
      '/store/unique-ids',
      '/users/unique-ids',
      '/bd-agency-access',
      '/store/unique-ids/users',
      '/store/distribute',
      '/store/frames',
      '/store/entries',
      '/store/entry',
      '/frames',
      '/entries',
      '/vip',
      '/vip-svip',
      '/identity-vip-studio',
      '/plans/recharge',
      '/plans/beans',
      '/plans/svip',
      '/king-of-kings',
      '/levels',
      '/host-levels',
      '/family',
      '/cp',
      '/gifts',
      '/gifts/*',
    ],
    allowedModules: [
      'Dashboard',
      'Users',
      'Finance',
      'Reports',
      'Settings',
      'Agency',
      'Host',
      'CustomerSupport',
      'HelpSupport',
      'Referrals',
      'Profile',
      'Store',
      'Gifts',
    ],
    allowedActions: ['*'],
  },

  bdLeader: {
    name: 'BD Leader',
    allowedRoutes: [
      '/dashboard',
      '/profile',
      '/team',
      '/employees',
      '/bds',
      '/bds/create',
      '/bds/request',
      '/agencies',
      '/agencies/create',
      '/agencies/request',
      '/hosts',
      '/hosts/create',
      '/hosts/request',
      '/customer-support',
      '/customer-support/create',
      '/customer-support/request',
      '/referrals/links',
      '/requests',
    ],
    allowedModules: ['Dashboard', 'BD', 'Agency', 'Host', 'CustomerSupport', 'Referrals', 'Profile'],
    allowedActions: ['view', 'create', 'edit', 'approve', 'reject'],
  },

  bd: {
    name: 'BD',
    allowedRoutes: [
      '/dashboard',
      '/profile',
      '/team',
      '/employees',
      '/agencies',
      '/agencies/create',
      '/agencies/request',
      '/hosts',
      '/hosts/create',
      '/hosts/request',
      '/referrals/links',
      '/requests',
    ],
    allowedModules: ['Dashboard', 'Agency', 'Host', 'Referrals', 'Profile'],
    allowedActions: ['view', 'create', 'edit', 'approve', 'reject'],
  },

  operator: {
    name: 'Operator',
    allowedRoutes: [
      '/country-managers',
      '/state-managers',
      '/dashboard',
      '/app-releases',
      '/screen-security',
      '/users',
      '/bd-agency-access',
      '/recharges',
      '/recharges/user',
      '/recharges/seller',
      '/super-admins',
      '/super-admins/create',
      '/super-admins/request',
      '/admins',
      '/admins/add',
      '/admins/create',
      '/admins/request',
      '/bd-leaders',
      '/bd-leaders/create',
      '/bd-leaders/request',
      '/bds',
      '/bds/create',
      '/bds/request',
      '/agencies',
      '/agencies/add',
      '/agencies/create',
      '/agencies/request',
      '/hosts',
      '/hosts/add',
      '/hosts/create',
      '/hosts/request',
      '/customer-support',
      '/customer-support/add',
      '/customer-support/create',
      '/customer-support/list',
      '/customer-support/request',
      '/ads',
      '/banners',
      '/live/rooms',
      '/cms',
      '/employees',
      '/help-support',
      '/host-levels',
      '/host-management',
      '/avatar-requests',
      '/bios',
      '/profile',
      '/referrals',
      '/referrals/links',
      '/reports',
      '/verification/requests',
      '/levels',
      '/family',
      '/cp',
      '/bans',
      '/bans/id',
      '/bans/device',
      '/bans/users',
      '/bans/history',
    ],
    allowedModules: [
      'Dashboard',
      'Users',
      'Finance',
      'Recharge',
      'SuperAdmin',
      'Admin',
      'BDLeader',
      'BD',
      'Agency',
      'Host',
      'CustomerSupport',
      'Reports',
      'HelpSupport',
      'Settings',
      'Rooms',
      'Banner',
      'HostLevels',
      'CMS',
      'Ads',
      'Employees',
      'Profile',
    ],
    allowedActions: ['*'],
  },

  agency: {
    name: 'Agency',
    allowedRoutes: [
      '/dashboard',
      '/hosts/create',
      '/hosts/request',
      '/hosts',
      '/my-hosts',
      '/referrals',
      '/referrals/links',
      '/profile',
    ],
    allowedModules: [
      'Dashboard',
      'Users',
      'Settings',
      'Host',
      'Referrals',
      'Profile',
    ],
    allowedActions: [
      'view',
      'create',
      'edit',
      'export',
    ],
  },

  host: {
    name: 'Host',
    allowedRoutes: [], // Web Login Disabled (HTTP 403)
    allowedModules: [],
    allowedActions: [],
  },

  coinSeller: {
    name: 'Coin Seller',
    allowedRoutes: [
      '/recharges/user',
      '/seller',
      '/seller/recharge',
      '/seller/stock',
      '/seller/history',
      '/seller/ledger',
      '/profile',
    ],
    allowedModules: [
      'Recharge',
      'Seller',
      'Finance',
      'Profile',
    ],
    allowedActions: [
      'view',
      'recharge',
    ],
  },

  customerSupport: {
    name: 'Customer Support',
    allowedRoutes: [
      '/dashboard',
      '/referrals',
      '/referrals/links',
      '/help-support',
      '/support-tickets',
      '/reports',
      '/complaints',
      '/profile',
    ],
    allowedModules: [
      'Dashboard',
      'CustomerSupport',
      'Complaints',
      'Reports',
      'Profile',
    ],
    allowedActions: [
      'view',
      'search',
      'reply',
      'export',
    ],
  },
};

/**
 * Check if a route is allowed for a given role
 */
export const isRouteAllowed = (role: string, route: string): boolean => {
  if (!role || role === 'owner') return true;

  const path = route.split('?')[0].split('#')[0];
  const compactRole = String(role || '').toLowerCase().replace(/[-_\s]/g, '');
  const canonicalRole =
    compactRole === 'countrymanager' ? 'countryManager'
    : compactRole === 'statemanager' ? 'stateManager'
    : compactRole === 'superadmin' ? 'superAdmin'
    : compactRole === 'bdleader' ? 'bdLeader'
    : compactRole === 'coinseller' ? 'coinSeller'
    : compactRole === 'customersupport' || compactRole === 'customerservice' ? 'customerSupport'
    : role;

  if (path === '/official-id-powers' || path.startsWith('/official-id-powers/')) {
    return canonicalRole === 'owner';
  }
  if (path === '/bans' || path.startsWith('/bans/') || path === '/device-limits' || path.startsWith('/device-limits/')) {
    return canonicalRole === 'owner' || canonicalRole === 'operator';
  }
  if (path === '/team' || path.startsWith('/team/')) return ['owner', 'operator', 'countryManager', 'country-manager', 'stateManager', 'state-manager', 'superAdmin', 'super-admin', 'admin', 'bdLeader', 'bd-leader', 'bd', 'agency', 'host'].includes(role);


  // Check if role is restricted from store, rooms, referrals, users, and messaging
  const normalizedRole = role.toLowerCase().replace(/[-_]/g, '');
  const isRestrictedRole = STORE_AND_OPS_RESTRICTED_ROLES.some(
    (r) => r.toLowerCase().replace(/[-_]/g, '') === normalizedRole
  );

  if (isRestrictedRole) {
    if (STORE_AND_OPS_RESTRICTED_ROUTES.some(
      (denied) => path === denied || path.startsWith(`${denied}/`)
    )) {
      return false;
    }
  }

  // Universal routes accessible to all authenticated roles
  const UNIVERSAL_ALLOWED_ROUTES = ['/dashboard', '/profile', '/tasks'];
  if (UNIVERSAL_ALLOWED_ROUTES.some((allowed) => path === allowed || path.startsWith(`${allowed}/`))) {
    return true;
  }

  const roleDef = ROLE_PERMISSION_MATRIX[canonicalRole] || ROLE_PERMISSION_MATRIX[role];
  if (!roleDef) return false;

  if (role === 'superAdmin' && SUPER_ADMIN_DENIED_ROUTES.some(
    (denied) => path === denied || path.startsWith(`${denied}/`)
  )) {
    return false;
  }

  if (role === 'admin' && ADMIN_DENIED_ROUTES.some(
    (denied) => path === denied || path.startsWith(`${denied}/`)
  )) {
    return false;
  }

  if (role === 'operator') {
    if (path === '/store/distribute' || path.startsWith('/store/distribute')) return true;
    if (OPERATOR_DENIED_ROUTES.some(
      (denied) => path === denied || path.startsWith(`${denied}/`)
    )) {
      return false;
    }
  }

  if (roleDef.allowedRoutes.includes('*')) return true;

  return roleDef.allowedRoutes.some((allowed) => {
    if (allowed === path) return true;
    if (allowed.endsWith('/*') && path.startsWith(allowed.slice(0, -2))) return true;
    if (path.startsWith(allowed + '/')) return true;
    return false;
  });
};

/**
 * Check if an action is permitted for a role on a module
 */
export const hasPermission = (role: string, moduleName: string, actionName: string): boolean => {
  const roleDef = ROLE_PERMISSION_MATRIX[role];
  if (!roleDef) return false;
  if (roleDef.allowedActions.includes('*')) return true;

  const moduleMatch = roleDef.allowedModules.includes('*') || roleDef.allowedModules.includes(moduleName);
  const actionMatch = roleDef.allowedActions.includes(actionName) || roleDef.allowedActions.includes('manage');

  return moduleMatch && actionMatch;
};
