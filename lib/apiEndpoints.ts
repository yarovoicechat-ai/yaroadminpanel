// Centralized API endpoint definitions

export const API_ENDPOINTS = {
    // Admin Authentication
    ADMIN: {
        LOGIN: '/api/admin/login',
        LOGOUT: '/api/admin/logout',
        PROFILE: '/api/admin/profile',
        UPDATE_PROFILE: '/api/admin/profile',
        SETTINGS: '/api/admin/settings',
        UPDATE_SETTINGS: '/api/admin/settings',

        // SuperAdmin: Manage Admins (legacy)
        CREATE_ADMIN: '/api/admin/create-admin',
        LIST_ADMINS: '/api/admin/list-admins',
        BLOCK_ADMIN: (id: string) => `/api/admin/block-admin/${id}`,

        // Role Hierarchy: Employee Management
        CREATE_EMPLOYEE: '/api/admin/employees/create',
        LIST_EMPLOYEES: '/api/admin/employees/list',
        BLOCK_EMPLOYEE: (id: string) => `/api/admin/employees/block/${id}`,
        OVERRIDE_LINKAGE: (id: string) => `/api/admin/employees/override/${id}`,
    },

    // Public Application Forms
    PUBLIC: {
        APPLY: '/api/public/apply',
        VERIFY_CODE: (code: string) => `/api/public/verify-code/${code}`,
    },

    // Dashboard Analytics
    DASHBOARD: {
        STATS: '/api/admin/dashboard/stats',
        REVENUE_CHART: '/api/admin/dashboard/revenue-chart',
        EARNINGS_CHART: '/api/admin/dashboard/earnings-chart',
        LIVE_TRENDS: '/api/live/admin/trends',
        COIN_DISTRIBUTION: '/api/admin/dashboard/coin-distribution',
    },

    // User Management
    USERS: {
        LIST: '/api/user',
        CREATE_FAKE: '/api/admin/users/create-fake',
        GET: (id: string) => `/api/user/${id}`,
        UPDATE: (id: string) => `/api/user/${id}`,
        DELETE: (id: string) => `/api/user/${id}`,
        BLOCK: (id: string) => `/api/user/block/${id}`,
        UNBLOCK: (id: string) => `/api/user/unblock/${id}`,
        UPLOAD_IMAGE: (id: string) => `/api/user/upload/${id}`,
        CUSTOM_ID: (id: string) => `/api/admin/users/${id}/custom-id`,
    },

    // Host Management
    HOSTS: {
        LIST: '/api/admin/hosts/list',
        APPLICATIONS: '/api/admin/hosts/applications',
        GET: (id: string) => `/api/host/${id}`,
        APPROVE: (id: string) => `/api/admin/hosts/approve/${id}`,
        BLOCK: (id: string) => `/api/admin/hosts/block/${id}`,
        SEND_FORM: (id: string) => `/api/host/send-form/${id}`,
    },

    // Call Management
    CALLS: {
        HISTORY: '/api/admin/calls/history',
        ACTIVE: '/api/admin/calls/active',
        TERMINATE: (id: string) => `/api/admin/calls/${id}/terminate`,
        DIAGNOSTICS: (id: string) => `/api/admin/calls/${id}/diagnostics`,
        RANKING: '/api/call/ranking',
        LEVELS: '/api/call/level',
    },

    // Reports/Moderation
    REPORTS: {
        LIST: '/api/admin/reports',
        GET: (id: string) => `/api/admin/reports/${id}`,
        RESOLVE: (id: string) => `/api/admin/reports/${id}/resolve`,
        DISMISS: (id: string) => `/api/admin/reports/${id}/dismiss`,
    },

    // Coin Pricing
    COINS: {
        LIST: '/api/coinsPrice',
        GET: (id: string) => `/api/coinsPrice/${id}`,
        CREATE: '/api/coinsPrice',
        UPDATE: (id: string) => `/api/coinsPrice/${id}`,
        DELETE: (id: string) => `/api/coinsPrice/${id}`,
    },

    // Frames/Levels
    FRAMES: {
        LIST: '/api/frames',
        CREATE: '/api/frames',
        DELETE: (id: string) => `/api/frames/${id}`,
    },

    // Avatars
    AVATARS: {
        LIST: (gender: string) => `/api/avatar/${gender}`,
        CREATE: '/api/avatar',
        DELETE: (id: string) => `/api/avatar/${id}`,
    },

    // Chat
    CHAT: {
        CONVERSATIONS: '/api/chat/conversations',
        MESSAGES: '/api/chat/messages',
    },

    // Withdrawals
    WITHDRAWALS: {
        PENDING: '/api/withdrawal/pending',
        PROCESS: '/api/withdrawal/process',
    },

    KYC: {
        PENDING: '/api/kyc/pending',
        PROCESS: '/api/kyc/update-status',
    },

    // Gifts
    GIFTS: {
        CATEGORIES: '/api/gifts/categories',
        CREATE_CATEGORY: '/api/gift/categories',
        LIST: '/api/gift/admin-all',
        CREATE: '/api/gift/create',
        UPDATE: (id: string) => `/api/gift/${id}`,
        TOGGLE: (id: string) => `/api/gift/${id}/toggle`,
        DELETE: (id: string) => `/api/gift/${id}`,
    },

    // Events
    EVENTS: {
        BROADCAST: '/api/admin/events/broadcast',
    },

    // Help & Support Tickets
    HELP: {
        LIST: '/api/admin/help',
        RESOLVE: '/api/admin/help/resolve',
        REPLY: (id: string) => `/api/admin/help/${id}/reply`,
    },

    // App Releases (APK / AAB Manager)
    APP_RELEASES: {
        UPLOAD: '/api/v1/app-releases/upload',
        ALL: '/api/v1/app-releases/all',
        LATEST: '/api/v1/app-releases/latest',
        DOWNLOAD: '/api/v1/app-releases/download',
        ACTIVATE: (id: string) => `/api/v1/app-releases/${id}/activate`,
        DELETE: (id: string) => `/api/v1/app-releases/${id}`,
    },

    // App Screens Directory & Security Controls
    APP_SCREENS: {
        ALL: '/api/v1/app-screens/all',
        PUBLIC_CONFIG: '/api/v1/app-screens/public-config',
        CREATE: '/api/v1/app-screens/create',
        UPDATE: (id: string) => `/api/v1/app-screens/${id}`,
        TOGGLE_SCREENSHOT: (id: string) => `/api/v1/app-screens/${id}/toggle-screenshot`,
        TOGGLE_RECORDING: (id: string) => `/api/v1/app-screens/${id}/toggle-recording`,
        DELETE: (id: string) => `/api/v1/app-screens/${id}`,
    },

    // Finance & Wallet Operations
    FINANCE: {
        OVERVIEW: '/api/admin/finance/overview',
        RECONCILIATION: '/api/admin/finance/reconciliation-status',
        RUN_RECONCILIATION: '/api/admin/finance/run-reconciliation',
        WALLET_ADJUST: '/api/admin/wallet/adjust',
    },

    // Greedy King 40% Target Financial Control (Owner & Super Admin Only)
    GREEDY_KING_FINANCIAL: {
        DASHBOARD: '/api/admin/greedy-king/financial/dashboard',
        DAILY: '/api/admin/greedy-king/financial/daily',
        MONTHLY: '/api/admin/greedy-king/financial/monthly',
        TRANSACTIONS: '/api/admin/greedy-king/financial/transactions',
        AUDIT: '/api/admin/greedy-king/financial/audit',
        EXPENSES: '/api/admin/greedy-king/financial/expenses',
        RECONCILE: '/api/admin/greedy-king/financial/reconcile',
    },

    // Live Room & Surveillance Operations
    LIVE: {
        ACTIVE_ROOMS: '/api/admin/rooms/active',
        ROOM_CLOSE: (id: string) => `/api/admin/rooms/${id}/close`,
        ROOM_PIN: (id: string) => `/api/admin/rooms/${id}/pin`,
        ROOM_PINNED_ORDER: '/api/admin/rooms/pinned-order',
    },

    // Store Management
    STORE: {
        ITEMS: '/api/store/items',
        ITEM: (id: string) => `/api/store/items/${id}`,
        CREATE: '/api/store/items',
        UPDATE: (id: string) => `/api/store/items/${id}`,
        DELETE: (id: string) => `/api/store/items/${id}`,
        TOGGLE: (id: string) => `/api/store/items/${id}/toggle`,
        RESET: '/api/store/reset-catalog',
    },

    // Entry Effects Management
    ENTRY_EFFECTS: {
        LIST: '/api/entry-effects/admin/all',
        PUBLIC_LIST: '/api/entry-effects',
        CREATE: '/api/entry-effects',
        UPDATE: (id: string) => `/api/entry-effects/${id}`,
        DELETE: (id: string) => `/api/entry-effects/${id}`,
        TOGGLE: (id: string) => `/api/entry-effects/${id}/toggle`,
    },

    // Media & Direct File Uploads
    UPLOAD: {
        FILE: '/api/upload/file',
        SIGNATURE: '/api/upload/signature',
    },

    // Family System
    FAMILY: {
        LIST: '/api/family',
        ADMIN_ALL: '/api/family/admin/all',
        CREATE: '/api/family/create',
        ADMIN_CREATE: '/api/family/admin/create',
        APPROVE: (id: string) => `/api/family/admin/${id}/approve`,
        REJECT: (id: string) => `/api/family/admin/${id}/reject`,
        UPDATE: (id: string) => `/api/family/admin/${id}`,
        DELETE: (id: string) => `/api/family/admin/${id}`,
    },

    // Couple (CP) System
    CP: {
        LIST: '/api/couple',
        ADMIN_ALL: '/api/couple/admin/all',
        UPDATE: (id: string) => `/api/couple/admin/${id}`,
        DELETE: (id: string) => `/api/couple/admin/${id}`,
    },

    // System Config & Feature Flags
    SYSTEM_CONFIG: {
        GET: '/api/system-config',
        TOGGLE: '/api/system-config/toggle',
        UPDATE: '/api/system-config/update',
    },

    // Recharge Plans
    RECHARGE_PLANS: {
        LIST: '/api/recharge-plans',
        ITEM: (id: string) => `/api/recharge-plans/${id}`,
        CREATE: '/api/recharge-plans',
        UPDATE: (id: string) => `/api/recharge-plans/${id}`,
        DELETE: (id: string) => `/api/recharge-plans/${id}`,
        TOGGLE: (id: string) => `/api/recharge-plans/${id}/toggle`,
    },

    // Beans Plans
    BEANS_PLANS: {
        LIST: '/api/beans-plans',
        ITEM: (id: string) => `/api/beans-plans/${id}`,
        CREATE: '/api/beans-plans',
        UPDATE: (id: string) => `/api/beans-plans/${id}`,
        DELETE: (id: string) => `/api/beans-plans/${id}`,
        TOGGLE: (id: string) => `/api/beans-plans/${id}/toggle`,
    },

    // VIP & SVIP Suite
    VIP_SVIP: {
        VIP_LIST: '/api/vip/admin/all',
        VIP_CREATE: '/api/vip/admin/create',
        VIP_UPDATE: (id: string) => `/api/vip/admin/${id}`,
        VIP_DELETE: (id: string) => `/api/vip/admin/${id}`,
        VIP_TOGGLE: (id: string) => `/api/vip/admin/${id}/toggle`,

        SVIP_LIST: '/api/vip/admin/svip/all',
        SVIP_CREATE: '/api/vip/admin/svip/create',
        SVIP_UPDATE: (id: string) => `/api/vip/admin/svip/${id}`,
        SVIP_DELETE: (id: string) => `/api/vip/admin/svip/${id}`,
        SVIP_TOGGLE: (id: string) => `/api/vip/admin/svip/${id}/toggle`,

        GRANT: '/api/vip/admin/grant',
    },

    // Agora Multi-Project Manager (Read-Only Telemetry View)
    AGORA: {
        PROJECTS: '/api/management/agora/projects',
        USAGE: '/api/management/agora/usage',
        USAGE_HISTORY: '/api/management/agora/usage/history',
        SWITCH_HISTORY: '/api/management/agora/switch-history',
    },
} as const;

