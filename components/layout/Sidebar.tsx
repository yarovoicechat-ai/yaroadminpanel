'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
    LayoutDashboard, Menu, X, LogOut, User, Award, Gift, UserX,
    Users, UserCheck, ShieldAlert, Video, Plus, Flag, HelpCircle,
    Ban, AlertOctagon, Calendar, MessageSquare, Bell, Share2,
    CheckSquare, FileCheck, DollarSign, Coins, Gem, ChevronDown, ChevronRight,
    Crown, Briefcase, Terminal, ShieldCheck, Shield, Settings, Headphones, Globe, Hash,
    FileText, Layers, Radio, Sliders, Image as ImageIcon, Download, Sparkles, ShoppingBag,
    Heart, Flame, Trash2, Swords, History, Key
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useAuth } from '@/contexts/AuthContext';
import { useModerationSocket } from '@/components/providers/ModerationSocketProvider';
import { apiClient } from '@/lib/apiClient';
import { isRouteAllowed, normalizeRbacRole } from '@/config/rbacMatrix';

interface SubmenuItem {
    name: string;
    href: string;
}

interface SidebarItem {
    name: string;
    href?: string;
    icon: any;
    submenu?: SubmenuItem[];
    category: string;
    ownerOnly?: boolean;
    allowedRoles?: string[];
}

interface SidebarSection {
    title: string;
    items: SidebarItem[];
    category: string;
}

export const roleConfig: Record<string, { label: string; color: string; bg: string; border: string; icon: any }> = {
    countryManager: { label: 'Country Manager', color: 'text-indigo-400', bg: 'bg-indigo-500/10', border: 'border-indigo-500/30', icon: Globe },
    'country-manager': { label: 'Country Manager', color: 'text-indigo-400', bg: 'bg-indigo-500/10', border: 'border-indigo-500/30', icon: Globe },
    countrymanager: { label: 'Country Manager', color: 'text-indigo-400', bg: 'bg-indigo-500/10', border: 'border-indigo-500/30', icon: Globe },
    stateManager: { label: 'State Manager', color: 'text-teal-400', bg: 'bg-teal-500/10', border: 'border-teal-500/30', icon: Globe },
    'state-manager': { label: 'State Manager', color: 'text-teal-400', bg: 'bg-teal-500/10', border: 'border-teal-500/30', icon: Globe },
    statemanager: { label: 'State Manager', color: 'text-teal-400', bg: 'bg-teal-500/10', border: 'border-teal-500/30', icon: Globe },
    'super-admin': { label: 'Super Admin', color: 'text-violet-400', bg: 'bg-violet-500/10', border: 'border-violet-500/30', icon: ShieldCheck },
    superadmin: { label: 'Super Admin', color: 'text-violet-400', bg: 'bg-violet-500/10', border: 'border-violet-500/30', icon: ShieldCheck },
    bdLeader: { label: 'BD Leader', color: 'text-indigo-400', bg: 'bg-indigo-500/10', border: 'border-indigo-500/30', icon: Shield },
    'bd-leader': { label: 'BD Leader', color: 'text-indigo-400', bg: 'bg-indigo-500/10', border: 'border-indigo-500/30', icon: Shield },
    bdleader: { label: 'BD Leader', color: 'text-indigo-400', bg: 'bg-indigo-500/10', border: 'border-indigo-500/30', icon: Shield },
    owner: { label: 'Owner', color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/30', icon: Crown },
    operator: { label: 'Operator', color: 'text-cyan-400', bg: 'bg-cyan-500/10', border: 'border-cyan-500/30', icon: UserCheck },
    superAdmin: { label: 'Super Admin', color: 'text-violet-400', bg: 'bg-violet-500/10', border: 'border-violet-500/30', icon: ShieldCheck },
    admin: { label: 'Admin', color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', icon: ShieldCheck },
    bd: { label: 'BD', color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/30', icon: Award },
    agency: { label: 'Agency', color: 'text-sky-400', bg: 'bg-sky-500/10', border: 'border-sky-500/30', icon: Briefcase },
    coinSeller: { label: 'Coin Seller', color: 'text-yellow-400', bg: 'bg-yellow-500/10', border: 'border-yellow-500/30', icon: Coins },
    customerSupport: { label: 'Customer Support', color: 'text-teal-400', bg: 'bg-teal-500/10', border: 'border-teal-500/30', icon: HelpCircle },
    host: { label: 'Host', color: 'text-pink-400', bg: 'bg-pink-500/10', border: 'border-pink-500/30', icon: Video },
};

const defaultRoleConfig = { label: 'Staff', color: 'text-slate-400', bg: 'bg-slate-500/10', border: 'border-slate-500/25', icon: User };

const storeSubmenu: SubmenuItem[] = [
    { name: 'Store Overview', href: '/store' },
    { name: '🎁 Asset Distribution', href: '/store/distribute' },
    { name: '🎁 Gifts Catalog', href: '/gifts' },
    { name: 'Name Effect', href: '/store/name-effects' },
    { name: 'Frames', href: '/store/frames' },
    { name: 'Chat Bubbles', href: '/store/chat-bubbles' },
    { name: 'Themes', href: '/store/themes' },
    { name: 'Entrances', href: '/store/entrances' },
    { name: 'Entry', href: '/store/entry' },
    { name: 'Entrance Effects', href: '/store/entries' },
    { name: 'Mic Waves', href: '/store/mic-waves' },
    { name: 'Profile Cards', href: '/store/profile-cards' },
    { name: 'Medals', href: '/store/medals' },
    { name: 'Room Cards', href: '/store/room-cards' },
    { name: 'Profile Entries', href: '/store/profile-entries' },
];

const uniqueIdSubmenu: SubmenuItem[] = [
    { name: 'User Unique IDs', href: '/users/unique-ids' },
    { name: 'Unique ID Levels', href: '/store/unique-id-levels' },
    { name: 'Store Catalog IDs', href: '/store/unique-ids' },
];

const levelSubmenu: SubmenuItem[] = [
    { name: 'Wealth Level (Gifter)', href: '/levels/wealth' },
    { name: 'Charm Level (Host)', href: '/levels/charm' },
    { name: 'Host Level Setup', href: '/host-levels' },
];

const vipCenterSubmenu: SubmenuItem[] = [
    { name: 'VIP Center Overview', href: '/vip-svip' },
    { name: '👑 SVIP Elite Tiers', href: '/vip-svip?tab=svip' },
    { name: '💎 SVIP Plan Builder', href: '/plans/svip' },
    { name: '⭐ VIP Packages', href: '/vip-svip?tab=vip' },
    { name: '🛡️ Grant VIP / SVIP', href: '/vip-svip?tab=grant' },
    { name: '🎬 Live Studio Simulator', href: '/vip-svip?tab=preview' },
];

const managementSidebarSections: SidebarSection[] = [
    {
        title: 'CORE CONSOLE',
        category: 'Dashboard',
        items: [
            { name: 'Team & Hosting Targets', href: '/team', icon: Users, category: 'Dashboard' },
            { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, category: 'Dashboard' },
            { name: 'Party Rooms (Pin)', href: '/rooms', icon: Radio, category: 'Dashboard' },
            { name: 'Asset Distribution', href: '/store/distribute', icon: Sparkles, category: 'Dashboard' },
            { name: 'Official ID Powers', href: '/official-id-powers', icon: Key, category: 'Dashboard', ownerOnly: true },
            { name: 'App Releases (APK)', href: '/app-releases', icon: Download, category: 'Dashboard' },
            { name: 'Screen Security & Code', href: '/screen-security', icon: ShieldCheck, category: 'Dashboard' },
            { name: 'Video Live Rooms', href: '/live/rooms', icon: Radio, category: 'Dashboard' },
            { name: 'App Settings', href: '/settings', icon: Settings, category: 'Settings' },
            { name: 'Agora RTC Status', href: '/settings/communication/agora', icon: Radio, category: 'Settings' },
            { name: 'System Logs', href: '/logs', icon: Terminal, category: 'Developer' }
        ]
    },
    {
        title: 'REFERRAL MANAGEMENT',
        category: 'Dashboard',
        items: [
            { name: 'User Refer & Earn', href: '/referrals', icon: Share2, category: 'Dashboard' },
            { name: 'Admin & Staff Referrals', href: '/referrals/links', icon: Users, category: 'Dashboard' }
        ]
    },
    {
        title: 'DEVICE & SECURITY CONTROL',
        category: 'Notifications',
        items: [
            { name: 'Device Limits & Bans', href: '/bans/device', icon: AlertOctagon, category: 'Notifications', allowedRoles: ['owner', 'operator'] },
            { name: 'ID & Account Bans', href: '/bans/id', icon: Ban, category: 'Notifications', allowedRoles: ['owner', 'operator'] },
            { name: 'Banned Users Directory', href: '/bans/users', icon: UserX, category: 'Notifications', allowedRoles: ['owner', 'operator'] },
            { name: 'Security & Ban History', href: '/bans/history', icon: History, category: 'Notifications', allowedRoles: ['owner', 'operator'] }
        ]
    },
    {
        title: 'APP CONTENT & ECONOMY',
        category: 'Dashboard',
        items: [
            { name: 'Gifts & Assets', href: '/gifts', icon: Gift, category: 'Dashboard' },
            { name: 'CMS Editor', href: '/cms', icon: FileText, category: 'Dashboard' },
            {
                name: 'Store Management',
                icon: ShoppingBag,
                category: 'Dashboard',
                submenu: storeSubmenu,
            },
            { name: 'User Unique IDs', href: '/users/unique-ids', icon: Hash, category: 'Dashboard' },
            { name: 'Unique ID', icon: Hash, category: 'Dashboard', submenu: uniqueIdSubmenu },
            { name: 'App Centers (BD/Agency/Host/Seller)', href: '/bd-agency-access', icon: Briefcase, category: 'Dashboard' },
            { name: 'Recharge Plans', href: '/plans/recharge', icon: Coins, category: 'Dashboard' },
            { name: 'Beans Plans', href: '/plans/beans', icon: Gem, category: 'Dashboard' },
            { name: 'King of Kings (KOK)', href: '/king-of-kings', icon: Crown, category: 'Dashboard' },
            {
                name: 'VIP Center (SVIP & VIP)',
                icon: Crown,
                category: 'Dashboard',
                submenu: vipCenterSubmenu,
            },
            { name: 'SVIP Plan Builder', href: '/plans/svip', icon: Sparkles, category: 'Dashboard' },
            { name: 'VIP & SVIP Suite', href: '/vip-svip', icon: Crown, category: 'Dashboard' },
            { name: 'Identity & VIP Studio', href: '/identity-vip-studio', icon: Sparkles, category: 'Dashboard' },
            { name: 'Avatars', href: '/avatars', icon: ImageIcon, category: 'Dashboard' },
            { name: 'Banners', href: '/banners', icon: Layers, category: 'Dashboard' },
            { name: 'Ads', href: '/ads', icon: Radio, category: 'Dashboard' },
            { name: 'Content Moderation', href: '/moderation/violations', icon: ShieldAlert, category: 'Dashboard' }
        ]
    },
    {
        title: 'EVENTS & MESSAGING',
        category: 'Notifications',
        items: [
            { name: 'Events', href: '/events', icon: Calendar, category: 'Notifications' },
            { name: 'Bulk Broadcast & Messages', href: '/messages/system', icon: MessageSquare, category: 'Notifications' },
            { name: 'Activity Messages', href: '/messages/activity', icon: Bell, category: 'Notifications' },
            { name: 'Staff Approval Requests', href: '/verification/requests', icon: FileCheck, category: 'Notifications' }
        ]
    }
];

const adminSidebarSections: SidebarSection[] = [
    {
        title: 'Core Console',
        category: 'Dashboard',
        items: [
            { name: 'Team & Hosting Targets', href: '/team', icon: Users, category: 'Dashboard' },
            { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, category: 'Dashboard' },
            { name: 'Room PK Battles', href: '/room-pk', icon: Swords, category: 'Dashboard' },
            { name: 'Video Access Control', href: '/video-access', icon: Video, category: 'Dashboard' },
            { name: 'Live Rooms (Pin)', href: '/rooms', icon: Radio, category: 'Dashboard' },
            { name: 'Asset Distribution', href: '/store/distribute', icon: Sparkles, category: 'Dashboard' },
            { name: 'Official ID Powers', href: '/official-id-powers', icon: Key, category: 'Dashboard', ownerOnly: true },
            { name: 'Agora RTC Status', href: '/settings/communication/agora', icon: Radio, category: 'Dashboard' },
        ]
    },
    {
        title: 'Store & Economy',
        category: 'Dashboard',
        items: [
            { name: 'Gifts & Assets', href: '/gifts', icon: Gift, category: 'Dashboard' },
            {
                name: 'Store Management',
                icon: ShoppingBag,
                category: 'Dashboard',
                submenu: storeSubmenu,
            },
            { name: 'Unique ID', icon: Hash, category: 'Dashboard', submenu: uniqueIdSubmenu },
            { name: 'Recharge Plans', href: '/plans/recharge', icon: Coins, category: 'Dashboard' },
            { name: 'Beans Plans', href: '/plans/beans', icon: Gem, category: 'Dashboard' },
            { name: 'King of Kings (KOK)', href: '/king-of-kings', icon: Crown, category: 'Dashboard' },
            {
                name: 'VIP Center (SVIP & VIP)',
                icon: Crown,
                category: 'Dashboard',
                submenu: vipCenterSubmenu,
            },
            { name: 'SVIP Plan Builder', href: '/plans/svip', icon: Sparkles, category: 'Dashboard' },
            { name: 'VIP & SVIP Suite', href: '/vip-svip', icon: Crown, category: 'Dashboard' },
            { name: 'Identity & VIP Studio', href: '/identity-vip-studio', icon: Sparkles, category: 'Dashboard' },
        ]
    },
    {
        title: 'Referral Management',
        category: 'Dashboard',
        items: [
            { name: 'User Refer & Earn', href: '/referrals', icon: Share2, category: 'Dashboard' },
            { name: 'Admin & Staff Referrals', href: '/referrals/links', icon: Users, category: 'Dashboard' }
        ]
    },
    {
        title: 'Users & Roles',
        category: 'Users',
        items: [
            {
                name: 'Users',
                icon: Users,
                category: 'Users',
                submenu: [
                    { name: 'User List', href: '/users' },
                    { name: 'User Unique IDs', href: '/users/unique-ids' },
                    { name: 'App Centers (BD/Agency/Host/Seller)', href: '/bd-agency-access' },
                ]
            },
            {
                name: 'User Unique IDs',
                href: '/users/unique-ids',
                icon: Hash,
                category: 'Users'
            },
            {
                name: 'App BD & Agency Access',
                href: '/bd-agency-access',
                icon: Briefcase,
                category: 'Users'
            },
            {
                name: 'Super Admin',
                icon: ShieldAlert,
                category: 'Users',
                submenu: [
                    { name: 'Create', href: '/super-admins/create' },
                    { name: 'Requests', href: '/super-admins/request' },
                    { name: 'List', href: '/super-admins' },
                    { name: 'Referral Links', href: '/referrals/links' }
                ]
            },
            {
                name: 'Admin',
                icon: ShieldCheck,
                category: 'Users',
                submenu: [
                    { name: 'Create', href: '/admins/create' },
                    { name: 'Requests', href: '/admins/request' },
                    { name: 'List', href: '/admins' },
                    { name: 'Referral Links', href: '/referrals/links' }
                ]
            },
            {
                name: 'BD Leader',
                icon: Shield,
                category: 'Users',
                submenu: [
                    { name: 'Create', href: '/bd-leaders/create' },
                    { name: 'Requests', href: '/bd-leaders/request' },
                    { name: 'List', href: '/bd-leaders' },
                    { name: 'Referral Links', href: '/referrals/links' }
                ]
            },
            {
                name: 'BD',
                icon: Award,
                category: 'Users',
                submenu: [
                    { name: 'Create', href: '/bds/create' },
                    { name: 'Requests', href: '/bds/request' },
                    { name: 'List', href: '/bds' },
                    { name: 'Referral Links', href: '/referrals/links' }
                ]
            },
            {
                name: 'Country Manager', icon: Globe, category: 'Users', submenu: [{ name: 'Create', href: '/country-managers/create' }, { name: 'Requests', href: '/country-managers/request' }, { name: 'List', href: '/country-managers' }, { name: 'Referral Links', href: '/referrals/links' }]
            },
            {
                name: 'State Manager', icon: Globe, category: 'Users', submenu: [{ name: 'Create', href: '/state-managers/create' }, { name: 'Requests', href: '/state-managers/request' }, { name: 'List', href: '/state-managers' }, { name: 'Referral Links', href: '/referrals/links' }]
            },
            {
                name: 'Operator',
                icon: UserCheck,
                category: 'Users',
                submenu: [
                    { name: 'Create', href: '/operators/create' },
                    { name: 'Requests', href: '/operators/request' },
                    { name: 'List', href: '/operators' }
                ]
            },
            {
                name: 'Agency',
                icon: Briefcase,
                category: 'Users',
                submenu: [
                    { name: 'Create', href: '/agencies/create' },
                    { name: 'Requests', href: '/agencies/request' },
                    { name: 'List', href: '/agencies' },
                    { name: 'Referral Links', href: '/referrals/links' }
                ]
            },
            {
                name: 'Host',
                icon: Video,
                category: 'Users',
                submenu: [
                    { name: 'Create', href: '/hosts/create' },
                    { name: 'Requests', href: '/hosts/request' },
                    { name: 'List', href: '/hosts' }
                ]
            },
            {
                name: 'Avatar Requests',
                href: '/avatar-requests',
                icon: User,
                category: 'Users'
            },
            {
                name: 'Default Bios',
                href: '/bios',
                icon: MessageSquare,
                category: 'Users'
            },
            {
                name: 'Host Management',
                href: '/host-management',
                icon: Video,
                category: 'Users'
            },
            {
                name: 'Seller',
                icon: Coins,
                category: 'Users',
                submenu: [
                    { name: 'Create', href: '/sellers/create' },
                    { name: 'Requests', href: '/sellers/request' },
                    { name: 'List', href: '/sellers' }
                ]
            },
            {
                name: 'Customer Support',
                icon: Headphones,
                category: 'Users',
                submenu: [
                    { name: 'Create', href: '/customer-support/create' },
                    { name: 'Requests', href: '/customer-support/request' },
                    { name: 'List', href: '/customer-support' }
                ]
            }
        ]
    },
    {
        title: 'Operations & Support',
        category: 'Reports',
        items: [
            { name: 'Reports', href: '/reports', icon: Flag, category: 'Reports' },
            { name: 'Help & Support', href: '/help-support', icon: HelpCircle, category: 'Reports' },
            { name: 'Account Deletions', href: '/deletions', icon: UserX, category: 'Reports' }
        ]
    },
    {
        title: 'Security & Verification',
        category: 'Notifications',
        items: [
            { name: 'Chat Violations', href: '/moderation/violations', icon: ShieldAlert, category: 'Notifications' },
            { name: 'ID Ban', href: '/bans/id', icon: Ban, category: 'Notifications', allowedRoles: ['owner', 'operator'] },
            { name: 'Device Limits & Bans', href: '/bans/device', icon: AlertOctagon, category: 'Notifications', allowedRoles: ['owner', 'operator'] },
            { name: 'Banned Users Directory', href: '/bans/users', icon: UserX, category: 'Notifications', allowedRoles: ['owner', 'operator'] },
            { name: 'Ban History Audit', href: '/bans/history', icon: History, category: 'Notifications', allowedRoles: ['owner', 'operator'] },
            { name: 'Event', href: '/events', icon: Calendar, category: 'Notifications' },
            { name: 'Bulk Broadcast & Messages', href: '/messages/system', icon: MessageSquare, category: 'Notifications' },
            { name: 'Activity', href: '/messages/activity', icon: Bell, category: 'Notifications' },
            {
                name: 'Verification Management',
                icon: FileCheck,
                category: 'Notifications',
                submenu: [
                    { name: 'Host/Agency/Admin Applications', href: '/verification/requests' },
                    { name: 'Face Verification Requests', href: '/verification/face' },
                    { name: 'KYC Verification Requests', href: '/verification/kyc' },
                    { name: 'Verification Reports', href: '/verification/reports' },
                    { name: 'Verification Settings', href: '/verification/settings' }
                ]
            }
        ]
    },
    {
        title: 'Finance & Recharges',
        category: 'Finance',
        items: [
            { name: 'Withdrawal', href: '/withdrawals', icon: DollarSign, category: 'Finance' },
            {
                name: 'Diamond Recharge',
                icon: Coins,
                category: 'Finance',
                submenu: [
                    { name: 'User', href: '/recharges/user' },
                    { name: 'Seller (Admin)', href: '/recharges/seller' },
                    { name: 'Recharge History', href: '/recharges/history' }
                ]
            },
            {
                name: 'Recharge History',
                href: '/recharges/history',
                icon: FileText,
                category: 'Finance'
            },
            {
                name: 'Seller Portal',
                icon: Gem,
                category: 'Finance',
                submenu: [
                    { name: 'Dashboard', href: '/seller' },
                    { name: 'User Recharge', href: '/seller/recharge' },
                    { name: 'Buy Stock', href: '/seller/stock' },
                    { name: 'Audit Logs', href: '/seller/history' },
                    { name: 'Profit & Ledger', href: '/seller/ledger' }
                ]
            }
        ]
    },
    {
        title: 'Enterprise Management',
        category: 'Users',
        items: [
            { name: 'Organization Chart', href: '/organization/chart', icon: Users, category: 'Users' },
            { name: 'Branches', href: '/organization/branches', icon: Briefcase, category: 'Users' },
            { name: 'Departments', href: '/organization/departments', icon: Users, category: 'Users' },
            { name: 'Teams', href: '/organization/teams', icon: UserCheck, category: 'Users' },
            { name: 'Task Management', href: '/tasks', icon: CheckSquare, category: 'Users' },
            { name: 'Calendar & Events', href: '/events', icon: Calendar, category: 'Users' }
        ]
    },
    {
        title: 'Enterprise V3 Suite',
        category: 'Settings',
        items: [
            { name: 'Settings', href: '/settings', icon: Settings, category: 'Settings' },
            { name: 'Agora RTC Status', href: '/settings/communication/agora', icon: Radio, category: 'Settings' },
            { name: 'Workflows', href: '/settings/workflows', category: 'Settings', icon: Calendar },
            { name: 'Permission Builder', href: '/security/permissions', category: 'Settings', icon: ShieldAlert },
            { name: 'Role Templates', href: '/security/templates', category: 'Settings', icon: ShieldCheck },
            { name: 'Compare Users', href: '/security/compare', category: 'Settings', icon: Users },
            { name: 'Referral Links', href: '/referrals/links', category: 'Settings', icon: Plus }
        ]
    },
    {
        title: 'AI Command Center 4.0',
        category: 'Dashboard',
        items: [
            { name: 'AI Insights & Copilot', href: '/ai/insights', icon: Terminal, category: 'Dashboard' },
            { name: 'AI Automation Hub', href: '/ai/automation', icon: ShieldCheck, category: 'Dashboard' }
        ]
    },
    {
        title: 'Live Analytics & Health',
        category: 'Reports',
        items: [
            { name: 'Video Live Rooms', href: '/live/rooms', icon: Radio, category: 'Reports' },
            { name: 'Live User Map', href: '/analytics/live-map', icon: Globe, category: 'Reports' },
            { name: 'System Health Monitor', href: '/health', icon: Terminal, category: 'Reports' }
        ]
    },
    {
        title: 'Executive Command 5.0',
        category: 'Dashboard',
        items: [
            { name: 'Owner Console (Role Changer)', href: '/owner', icon: Crown, category: 'Dashboard' },
            { name: 'Test & Fake ID Management', href: '/owner/test-fake-ids', icon: UserX, category: 'Dashboard', ownerOnly: true },
            { name: 'Room ID Management', href: '/owner/rooms', icon: Hash, category: 'Dashboard', ownerOnly: true },
            { name: 'Custom Room ID', href: '/owner/rooms/custom', icon: Key, category: 'Dashboard', ownerOnly: true },
            {
                name: 'Data Cleanup',
                icon: Trash2,
                category: 'Dashboard',
                ownerOnly: true,
                submenu: [
                    { name: 'Chat Cleanup', href: '/owner/cleanup/chat' },
                    { name: 'Room Cleanup', href: '/owner/cleanup/room' },
                    { name: 'Cleanup History', href: '/owner/cleanup/history' }
                ]
            },
            { name: 'Migration History', href: '/owner/migration-history', icon: History, category: 'Dashboard', ownerOnly: true },
            { name: 'Room PK Management', href: '/room-pk', icon: Swords, category: 'Dashboard' },
            { name: 'Video Access Management', href: '/video-access', icon: Video, category: 'Dashboard' },
            { name: 'Greedy King Financial Control', href: '/finance/greedy-king', icon: Crown, category: 'Dashboard', allowedRoles: ['owner', 'superAdmin'] },
            { name: 'Finance & Wallet Ledger', href: '/finance/ledger', icon: DollarSign, category: 'Dashboard' },
            { name: 'Compliance & GDPR', href: '/compliance', icon: ShieldCheck, category: 'Dashboard' }
        ]
    },
    {
        title: 'Greedy King Financial',
        category: 'Dashboard',
        items: [
            { name: 'Greedy King Financial Control', href: '/finance/greedy-king', icon: Crown, category: 'Dashboard', allowedRoles: ['owner', 'superAdmin'] },
        ]
    },
    {
        title: 'Developer & System Control',
        category: 'Developer',
        items: [
            { name: 'System Logs', href: '/logs', icon: Terminal, category: 'Developer' },
            { name: 'Audit Center', href: '/security/audit-center', icon: ShieldCheck, category: 'Developer' },
            { name: 'Audit Logs', href: '/security/logs', icon: FileText, category: 'Developer' },
            { name: 'API Center', href: '/api-center', icon: Terminal, category: 'Developer' }
        ]
    }
];

export default function Sidebar() {
    const { user, logout } = useAuth();
    const { unreadViolationCount } = useModerationSocket();
    const pathname = usePathname();
    const [isOpen, setIsOpen] = useState(true);
    const [isMobile, setIsMobile] = useState(false);
    const [expandedMenus, setExpandedMenus] = useState<Record<string, boolean>>({});
    const [allowedMenus, setAllowedMenus] = useState<string[]>([]);
    const [allowedPages, setAllowedPages] = useState<string[]>([]);
    const [permissionsLoaded, setPermissionsLoaded] = useState(false);
    const [verificationCounts, setVerificationCounts] = useState({ face: 0, kyc: 0 });

    useEffect(() => {
        apiClient.get<any>('/api/v1/admin/verifications/reports/summary').then((response) => {
            const face = (response.data?.face || []).find((row: any) => row._id === 'PENDING')?.count || 0;
            const kyc = (response.data?.kyc || []).find((row: any) => row._id === 'PENDING')?.count || 0;
            setVerificationCounts({ face, kyc });
        }).catch(() => undefined);
    }, []);

    useEffect(() => {
        const checkMobile = () => {
            setIsMobile(window.innerWidth < 768);
            if (window.innerWidth < 768) setIsOpen(false);
            else setIsOpen(true);
        };
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    // Auto-expand submenus if active route
    useEffect(() => {
        [...managementSidebarSections, ...adminSidebarSections].forEach(section => {
            section.items.forEach(item => {
                if (item.submenu) {
                    const isSubActive = item.submenu.some(sub => pathname === sub.href || (sub.href !== '/' && pathname.startsWith(sub.href)));
                    if (isSubActive) {
                        setExpandedMenus(prev => ({ ...prev, [item.name]: true }));
                    }
                }
            });
        });
    }, [pathname]);

    // Load permitted menus dynamically
    useEffect(() => {
        const fetchPermissions = async () => {
            try {
                if (!user) return;
                const normalizedUserRole = (user.role || '').toLowerCase().replace(/[-_\s]/g, '');
                if (['owner', 'countrymanager', 'statemanager', 'superadmin', 'admin', 'bdleader', 'bd', 'agency', 'operator', 'coinseller', 'customersupport'].includes(normalizedUserRole)) {
                    setAllowedMenus(['*']);
                    setAllowedPages(['*']);
                    setPermissionsLoaded(true);
                    return;
                }

                const res = await apiClient.get('/api/ems/my-permissions');
                if (res.success && res.data) {
                    setAllowedMenus(Array.isArray(res.data.menus) ? res.data.menus : []);
                    setAllowedPages(Array.isArray(res.data.pages) ? res.data.pages : []);
                }
            } catch (err) {
                console.error('Failed to load menu permissions', err);
            } finally {
                setPermissionsLoaded(true);
            }
        };

        fetchPermissions();
    }, [user]);

    const toggleMenu = (name: string) => {
        setExpandedMenus(prev => ({
            ...prev,
            [name]: !prev[name]
        }));
    };

    const hasDynamicRoute = (href: string) => {
        if (href === '/team') return isRouteAllowed(user?.role || 'user', href);
        if (!permissionsLoaded || user?.role === 'owner') return true;
        if (allowedPages.length === 0) return true;
        return allowedPages.includes('*') ||
            allowedPages.includes(href) ||
            allowedPages.includes(href.replace(/^\//, ''));
    };

    const hasDynamicMenu = (category: string) => {
        if (!permissionsLoaded || user?.role === 'owner') return true;
        if (allowedPages.length === 0 && allowedMenus.length === 0) return true;
        return allowedMenus.includes('*') || allowedMenus.includes(category);
    };

    const [mounted, setMounted] = useState(false);
    const [isManagementPanel, setIsManagementPanel] = useState(false);

    useEffect(() => {
        setMounted(true);
        if (typeof window !== 'undefined') {
            const isMgmt = window.location.hostname.includes('management') ||
                window.location.pathname.startsWith('/management');
            setIsManagementPanel(!!isMgmt);
        }
    }, [pathname]);

    const activeSections = (mounted && isManagementPanel) ? managementSidebarSections : adminSidebarSections;

    const filteredSections = activeSections.map(section => {
        const canonicalRole = normalizeRbacRole(user?.role || 'user');
        const roleStr = canonicalRole.toLowerCase();
        const isStoreOpsRestricted = ['countrymanager', 'statemanager', 'admin', 'superadmin', 'customersupport', 'cs', 'bd', 'bdleader', 'agency', 'coinseller', 'seller'].includes(roleStr);
        const isStoreEconomyHidden = isStoreOpsRestricted || roleStr === 'operator';

        if (!hasDynamicMenu(section.category) && !section.items.some(item => item.href === '/team' && isRouteAllowed(canonicalRole, '/team'))) return null;

        if (roleStr !== 'owner' && section.title.toUpperCase() === 'USER REFER & EARN') return null;

        // Hide Store & Economy completely for non-owner roles
        if (isStoreEconomyHidden && (
            section.title.toUpperCase().includes('STORE') ||
            section.title.toUpperCase().includes('ECONOMY')
        )) {
            return null;
        }

        const isFinanceRestricted = !['owner', 'operator', 'coinseller'].includes(roleStr);
        if (isFinanceRestricted && (section.title.toUpperCase().includes('FINANCE') || section.title.toUpperCase().includes('RECHARGE'))) {
            return null;
        }

        const filteredItems = section.items.map(item => {
            if (item.ownerOnly && roleStr !== 'owner') {
                return null;
            }
            if (item.allowedRoles && !item.allowedRoles.map((r) => normalizeRbacRole(r).toLowerCase()).includes(roleStr)) {
                return null;
            }
            if (isStoreOpsRestricted) {
                const itemName = (item.name || '').toLowerCase();
                const itemHref = (item.href || '').toLowerCase();
                if (
                    itemHref === '/live/rooms' || itemHref === '/rooms' || itemHref.startsWith('/rooms/') ||
                    itemHref === '/store/distribute' || itemHref.startsWith('/store/distribute') ||
                    itemHref === '/referrals' || itemHref === '/referrals/user' ||
                    itemHref === '/users' || itemHref.startsWith('/users') ||
                    itemHref === '/bd-agency-access' || itemHref.startsWith('/bd-agency-access') ||
                    itemHref === '/messages/system' || itemHref.startsWith('/messages/system') ||
                    itemHref === '/messages/activity' || itemHref.startsWith('/messages/activity') ||
                    itemHref.startsWith('/verification') ||
                    itemName.includes('live rooms') ||
                    itemName.includes('asset distribution') ||
                    itemName.includes('user refer') ||
                    itemName.includes('app bd & agency') ||
                    itemName === 'users' ||
                    itemName.includes('system message') ||
                    itemName === 'activity' ||
                    itemName.includes('verification')
                ) {
                    return null;
                }
            }

            if (item.submenu && item.submenu.length > 0) {
                const validSubmenu = item.submenu.filter(sub => {
                    if (isStoreOpsRestricted) {
                        const subHref = (sub.href || '').toLowerCase();
                        const subName = (sub.name || '').toLowerCase();
                        if (
                            subHref === '/rooms' || subHref.startsWith('/rooms/') ||
                            subHref === '/store/distribute' || subHref.startsWith('/store/distribute') ||
                            subHref === '/referrals' || subHref === '/referrals/user' ||
                            subHref === '/users' || subHref.startsWith('/users') ||
                            subHref === '/bd-agency-access' || subHref.startsWith('/bd-agency-access') ||
                            subHref === '/messages/system' || subHref.startsWith('/messages/system') ||
                            subHref === '/messages/activity' || subHref.startsWith('/messages/activity') ||
                            subHref.startsWith('/verification') ||
                            subName.includes('asset distribution') ||
                            subName === 'user list' ||
                            subName.includes('app bd & agency') ||
                            subName.includes('verification')
                        ) {
                            return false;
                        }
                    }
                    return isRouteAllowed(canonicalRole, sub.href) && hasDynamicRoute(sub.href);
                });
                if (validSubmenu.length === 0) return null;
                return {
                    ...item,
                    submenu: validSubmenu
                };
            }
            if (item.href && isRouteAllowed(canonicalRole, item.href) && hasDynamicRoute(item.href)) {
                return item;
            }
            return null;
        }).filter(Boolean) as SidebarItem[];

        if (filteredItems.length === 0) return null;

        return {
            ...section,
            items: filteredItems
        };
    }).filter(Boolean) as SidebarSection[];

    const displayedSections = filteredSections;
    const canonicalHeaderRole = normalizeRbacRole(user?.role || 'user');
    const currentRole = user?.role ? (roleConfig[canonicalHeaderRole] || roleConfig[user.role] || defaultRoleConfig) : defaultRoleConfig;
    const RoleIcon = currentRole.icon;

    return (
        <>
            {/* Mobile Toggle Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="fixed top-4 left-4 z-50 p-2.5 rounded-xl bg-slate-900/90 text-white md:hidden hover:bg-slate-800 transition-all shadow-xl border border-white/10 backdrop-blur-xl"
                aria-label="Toggle Sidebar"
            >
                {isOpen ? <X size={20} /> : <Menu size={20} />}
            </button>

            {/* Mobile Overlay */}
            <AnimatePresence>
                {isOpen && isMobile && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="fixed inset-0 z-30 bg-black/80 backdrop-blur-md md:hidden"
                        onClick={() => setIsOpen(false)}
                    />
                )}
            </AnimatePresence>

            {/* Sidebar Container */}
            <aside
                className={cn(
                    "fixed inset-y-0 left-0 z-40 flex h-screen w-72 flex-col border-r border-white/10 bg-[#070a13]/95 backdrop-blur-2xl transition-transform duration-300 md:relative md:translate-x-0 shadow-2xl shadow-black/80",
                    !isOpen && isMobile ? "-translate-x-full" : "translate-x-0"
                )}
            >
                {/* Brand Header */}
                <div className="p-4 border-b border-pink-500/20 bg-gradient-to-r from-pink-500/10 via-purple-500/5 to-transparent">
                    <div className="flex items-center gap-3.5">
                        <div className="relative">
                            <div className="h-12 w-12 rounded-2xl bg-gradient-to-tr from-pink-500 via-purple-500 to-cyan-400 p-[1.5px] shadow-lg shadow-pink-500/30">
                                <div className="h-full w-full rounded-[14px] bg-[#0c101d] flex items-center justify-center overflow-hidden">
                                    <img
                                        src="/logo.png"
                                        alt="YARO"
                                        className="h-full w-full object-cover"
                                    />
                                </div>
                            </div>
                            <span className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full bg-emerald-500 border-2 border-[#070a13] shadow-sm animate-pulse" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                                <h1 className="text-lg font-black tracking-tight bg-gradient-to-r from-pink-400 via-purple-300 to-white bg-clip-text text-transparent">
                                    Yaro Command
                                </h1>
                            </div>
                            <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="h-1.5 w-1.5 rounded-full bg-pink-400 animate-ping" />
                                <p className="text-[10px] font-black tracking-[0.16em] uppercase text-pink-400">
                                    {currentRole.label} Suite
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Navigation Sections */}
                <nav className="flex-1 space-y-5 overflow-y-auto px-3.5 py-4 custom-scrollbar">
                    {displayedSections.map((section, idx) => (
                        <div key={idx} className="space-y-1">
                            <h3 className="px-3 text-[10px] font-bold tracking-[0.2em] text-slate-500 uppercase">
                                {section.title}
                            </h3>
                            <div className="space-y-1 pt-1">
                                {section.items.map((item) => {
                                    const hasSubmenu = !!item.submenu;
                                    const isExpanded = !!expandedMenus[item.name];
                                    const isActive = item.href ? (pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href))) : false;

                                    if (hasSubmenu) {
                                        return (
                                            <div key={item.name} className="space-y-0.5">
                                                <button
                                                    onClick={() => toggleMenu(item.name)}
                                                    className={cn(
                                                        "w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-all duration-200 text-sm font-medium",
                                                        isExpanded
                                                            ? "text-white bg-white/[0.06] shadow-sm"
                                                            : "text-slate-400 hover:text-white hover:bg-white/[0.04]"
                                                    )}
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <item.icon size={18} className={cn(isExpanded ? "text-violet-400" : "text-slate-500")} />
                                                        <span>{item.name}</span>
                                                    </div>
                                                    {isExpanded ? <ChevronDown size={14} className="text-slate-400" /> : <ChevronRight size={14} className="text-slate-500" />}
                                                </button>

                                                <AnimatePresence initial={false}>
                                                    {isExpanded && (
                                                        <motion.div
                                                            initial={{ height: 0, opacity: 0 }}
                                                            animate={{ height: 'auto', opacity: 1 }}
                                                            exit={{ height: 0, opacity: 0 }}
                                                            transition={{ duration: 0.2 }}
                                                            className="overflow-hidden pl-7 pr-1 space-y-1 pt-1 border-l border-white/5 ml-4"
                                                        >
                                                            {item.submenu?.map((sub) => {
                                                                const isSubActive = pathname === sub.href;
                                                                return (
                                                                    <Link
                                                                        key={sub.href}
                                                                        href={sub.href}
                                                                        onClick={() => {
                                                                            if (window.innerWidth < 768) setIsOpen(false);
                                                                        }}
                                                                        className={cn(
                                                                            "block px-3 py-2 text-xs font-medium rounded-lg transition-all",
                                                                            isSubActive
                                                                                ? "text-cyan-300 bg-cyan-500/15 border border-cyan-500/30 shadow-sm shadow-cyan-500/10"
                                                                                : "text-slate-400 hover:text-white hover:bg-white/[0.05]"
                                                                        )}
                                                                    >
                                                                        <span className="flex items-center justify-between gap-2">
                                                                            <span>{sub.name}</span>
                                                                            {sub.href === '/verification/face' && verificationCounts.face > 0 ? (
                                                                                <span className="rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 px-2 py-0.5 text-[10px] font-bold">
                                                                                    {verificationCounts.face}
                                                                                </span>
                                                                            ) : null}
                                                                            {sub.href === '/verification/kyc' && verificationCounts.kyc > 0 ? (
                                                                                <span className="rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 px-2 py-0.5 text-[10px] font-bold">
                                                                                    {verificationCounts.kyc}
                                                                                </span>
                                                                            ) : null}
                                                                        </span>
                                                                    </Link>
                                                                );
                                                            })}
                                                        </motion.div>
                                                    )}
                                                </AnimatePresence>
                                            </div>
                                        );
                                    }

                                    return (
                                        <Link
                                            key={item.href}
                                            href={item.href!}
                                            onClick={() => {
                                                if (window.innerWidth < 768) setIsOpen(false);
                                            }}
                                            className={cn(
                                                "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group text-sm font-medium",
                                                isActive
                                                    ? "text-white bg-gradient-to-r from-violet-600/25 via-indigo-600/20 to-transparent border-l-2 border-violet-400 shadow-md shadow-violet-900/20"
                                                    : "text-slate-400 hover:text-white hover:bg-white/[0.04]"
                                            )}
                                        >
                                            <item.icon size={18} className={cn(isActive ? "text-violet-400" : "text-slate-500 group-hover:text-slate-300 transition-colors")} />
                                            <span className="flex-1">{item.name}</span>
                                            {item.href === '/moderation/violations' && unreadViolationCount > 0 && (
                                                <span className="rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 px-2 py-0.5 text-[10px] font-bold shadow-sm">
                                                    {unreadViolationCount}
                                                </span>
                                            )}
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </nav>

                {/* Footer User Profile & Theme */}
                <div className="p-3.5 mt-auto border-t border-white/10 bg-black/20 space-y-2.5">
                    <div className={cn(
                        "flex items-center justify-between gap-3 rounded-2xl border p-2.5 backdrop-blur-xl transition-all",
                        currentRole.bg,
                        currentRole.border
                    )}>
                        <div className="flex items-center gap-2.5 overflow-hidden">
                            <div className={cn(
                                "h-9 w-9 rounded-xl border flex items-center justify-center text-xs font-bold shrink-0 shadow-inner",
                                currentRole.color,
                                currentRole.border,
                                "bg-slate-900/80"
                            )}>
                                <RoleIcon size={18} />
                            </div>
                            <div className="overflow-hidden">
                                <p className={cn("text-[9px] font-black uppercase tracking-wider", currentRole.color)}>
                                    {currentRole.label}
                                </p>
                                <p className="text-xs font-bold text-white truncate max-w-[100px]">
                                    {user?.name || 'Administrator'}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-1">
                            <ThemeToggle />
                            <button
                                onClick={logout}
                                title="Sign Out"
                                className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                            >
                                <LogOut size={16} />
                            </button>
                        </div>
                    </div>
                </div>
            </aside>
        </>
    );
}
