
export const STORE_AND_OPS_RESTRICTED_ROLES = [
  'countrymanager',
  'countryManager',
  'country-manager',
  'statemanager',
  'stateManager',
  'state-manager',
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
  '/room-pk',
  '/video-access',
  '/live',
  '/store',
  '/store/distribute',
  '/gifts',
  '/plans/recharge',
  '/plans/beans',
  '/plans/svip',
  '/king-of-kings',
  '/vip',
  '/vip-svip',
  '/identity-vip-studio',
  '/referrals/user',
  '/users',
  '/bd-agency-access',
  '/messages',
  '/verification',
  '/app-releases',
  '/screen-security',
  '/settings',
  '/security',
  '/organization',
  '/ai',
  '/analytics',
  '/health',
  '/owner',
  '/finance',
  '/compliance',
  '/logs',
  '/api-center',
  '/deletions',
  '/moderation',
  '/events',
  '/cms',
  '/avatars',
  '/banners',
  '/ads',
  '/tasks',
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
  '/app-releases',
  '/screen-security',
  '/tasks',
  '/settings',
  '/logs',
  '/owner',
  '/room-pk',
  '/video-access',
  '/live',
  '/events',
  '/messages',
  '/moderation',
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
  '/app-releases',
  '/screen-security',
  '/tasks',
  '/settings',
  '/logs',
  '/owner',
  '/room-pk',
  '/video-access',
  '/live',
  '/events',
  '/messages',
  '/moderation',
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
    '/reports',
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
    '/reports',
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
      '/team',
      '/employees',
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
      '/reports',
      '/help-support',
      '/referrals/links',
      '/recruitment',
      '/requests',
      '/profile',
      '/finance/greedy-king',
    ],
    allowedModules: [
      'Dashboard',
      'Reports',
      'Admin',
      'BDLeader',
      'BD',
      'Agency',
      'Host',
      'CustomerSupport',
      'HelpSupport',
      'Referrals',
      'Profile',
    ],
    allowedActions: ['*'],
  },

  admin: {
    name: 'Admin',
    allowedRoutes: [
      '/dashboard',
      '/team',
      '/employees',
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
      '/reports',
      '/help-support',
      '/referrals/links',
      '/recruitment',
      '/requests',
      '/profile',
    ],
    allowedModules: [
      'Dashboard',
      'Reports',
      'BDLeader',
      'BD',
      'Agency',
      'Host',
      'CustomerSupport',
      'HelpSupport',
      'Referrals',
      'Profile',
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
      '/dashboard',
      '/recharges/user',
      '/seller',
      '/seller/recharge',
      '/seller/stock',
      '/seller/history',
      '/seller/ledger',
      '/profile',
    ],
    allowedModules: [
      'Dashboard',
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

export const normalizeRbacRole = (role?: string | null): string => {
  const compactRole = String(role || '').trim().toLowerCase().replace(/[-_\s]/g, '');
  if (!compactRole) return 'user';
  if (compactRole === 'owner') return 'owner';
  if (compactRole === 'operator') return 'operator';
  if (compactRole === 'countrymanager') return 'countryManager';
  if (compactRole === 'statemanager') return 'stateManager';
  if (compactRole === 'superadmin') return 'superAdmin';
  if (compactRole === 'admin') return 'admin';
  if (compactRole === 'bdleader') return 'bdLeader';
  if (compactRole === 'bd') return 'bd';
  if (compactRole === 'agency') return 'agency';
  if (compactRole === 'coinseller' || compactRole === 'seller') return 'coinSeller';
  if (compactRole === 'customersupport' || compactRole === 'customerservice' || compactRole === 'cs') return 'customerSupport';
  if (compactRole === 'host') return 'host';
  return String(role || 'user');
};

/**
 * Check if a route is allowed for a given role
 */
export const isRouteAllowed = (role: string, route: string): boolean => {
  if (!role) return false;

  const path = route.split('?')[0].split('#')[0];
  const canonicalRole = normalizeRbacRole(role);
  if (canonicalRole === 'owner') return true;

  if (path === '/finance/greedy-king' || path.startsWith('/finance/greedy-king/')) {
    return canonicalRole === 'owner' || canonicalRole === 'superAdmin';
  }
  if (path === '/official-id-powers' || path.startsWith('/official-id-powers/')) {
    return canonicalRole === 'owner';
  }
  if (path === '/bans' || path.startsWith('/bans/') || path === '/device-limits' || path.startsWith('/device-limits/')) {
    return canonicalRole === 'owner' || canonicalRole === 'operator';
  }
  if (path === '/team' || path.startsWith('/team/')) {
    return ['owner', 'operator', 'countryManager', 'stateManager', 'superAdmin', 'admin', 'bdLeader', 'bd', 'agency', 'host'].includes(canonicalRole);
  }

  // Keep User Refer & Earn restricted while allowing Staff Referral Links for authorized hierarchy roles
  const normalizedRole = canonicalRole.toLowerCase();
  const isRestrictedRole = STORE_AND_OPS_RESTRICTED_ROLES.some(
    (r) => r.toLowerCase().replace(/[-_\s]/g, '') === normalizedRole
  );

  if (isRestrictedRole) {
    if (path === '/referrals' || path === '/referrals/user' || path.startsWith('/referrals/user/')) {
      return false;
    }
    if (STORE_AND_OPS_RESTRICTED_ROUTES.some(
      (denied) => path === denied || path.startsWith(`${denied}/`)
    )) {
      return false;
    }
  }

  // Universal routes accessible to all authenticated panel roles
  const UNIVERSAL_ALLOWED_ROUTES = ['/dashboard', '/profile'];
  if (UNIVERSAL_ALLOWED_ROUTES.some((allowed) => path === allowed || path.startsWith(`${allowed}/`))) {
    return true;
  }

  const roleDef = ROLE_PERMISSION_MATRIX[canonicalRole] || ROLE_PERMISSION_MATRIX[role];
  if (!roleDef) return false;

  if (canonicalRole === 'superAdmin' && SUPER_ADMIN_DENIED_ROUTES.some(
    (denied) => path === denied || path.startsWith(`${denied}/`)
  )) {
    return false;
  }

  if (canonicalRole === 'admin' && ADMIN_DENIED_ROUTES.some(
    (denied) => path === denied || path.startsWith(`${denied}/`)
  )) {
    return false;
  }

  if (canonicalRole === 'operator') {
    if (path === '/referrals' || path === '/referrals/user' || path.startsWith('/referrals/user/')) return false;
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
  const canonicalRole = normalizeRbacRole(role);
  const roleDef = ROLE_PERMISSION_MATRIX[canonicalRole] || ROLE_PERMISSION_MATRIX[role];
  if (!roleDef) return false;
  if (roleDef.allowedActions.includes('*')) return true;

  const moduleMatch = roleDef.allowedModules.includes('*') || roleDef.allowedModules.includes(moduleName);
  const actionMatch = roleDef.allowedActions.includes(actionName) || roleDef.allowedActions.includes('manage');

  return moduleMatch && actionMatch;
};
