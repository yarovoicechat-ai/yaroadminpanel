'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import {
    Table, TableBody, TableCell, TableHead,
    TableHeader, TableRow,
} from '@/components/ui/Table';
import {
    Shield, Search, RefreshCw, Eye, Trash2, Ban, CheckCircle,
    Key, ChevronLeft, ChevronRight, Users, Mail, Phone, MapPin,
    X, TrendingUp, Award, Loader2, ArrowRight, Plus, Layers, Copy,
    ArrowUpDown, ArrowRightLeft
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/apiClient';
import { useAuth } from '@/contexts/AuthContext';
import { PromoteTransferModal, PromoteTransferTarget } from '@/components/dashboard/PromoteTransferModal';
import { documentFileType } from '@/lib/documentFiles';
import { isRouteAllowed, normalizeRbacRole } from '@/config/rbacMatrix';

export type UnifiedRoleKey =
    | 'super-admin'
    | 'admin'
    | 'country-manager'
    | 'state-manager'
    | 'bd-leader'
    | 'bd'
    | 'agency';

interface RoleConfig {
    title: string;
    subtitle: string;
    gradient: string;
    createHref?: string;
    createLabel?: string;
    showRegionColumn: boolean;
    showAgencyCodeColumn: boolean;
    allowResetPassword: boolean;
    allowDelete: boolean;
    downlineTabs: Array<{ key: string; label: string }>;
}

const ROLE_CONFIGS: Record<UnifiedRoleKey, RoleConfig> = {
    'super-admin': {
        title: 'Super Admin List',
        subtitle: 'Manage Super Admin accounts, inspect all subordinate roles under them & track full team performance.',
        gradient: 'from-violet-400 to-pink-400',
        createHref: '/super-admins/create',
        createLabel: 'Create Super Admin',
        showRegionColumn: true,
        showAgencyCodeColumn: false,
        allowResetPassword: true,
        allowDelete: true,
        downlineTabs: [
            { key: 'all', label: 'All Under' },
            { key: 'admin', label: 'Admins' },
            { key: 'country-manager', label: 'Country Managers' },
            { key: 'state-manager', label: 'State Managers' },
            { key: 'bd-leader', label: 'BD Leaders' },
            { key: 'bd', label: 'BDs' },
            { key: 'agency', label: 'Agencies' },
            { key: 'host', label: 'Hosts' },
        ],
    },
    admin: {
        title: 'Admin List',
        subtitle: 'Manage Admin accounts, drill down into their Country/State Managers, BDs, Agencies & Hosts with live performance.',
        gradient: 'from-emerald-400 to-cyan-400',
        createHref: '/admins/create',
        createLabel: 'Create Admin',
        showRegionColumn: true,
        showAgencyCodeColumn: false,
        allowResetPassword: true,
        allowDelete: true,
        downlineTabs: [
            { key: 'all', label: 'All Under' },
            { key: 'country-manager', label: 'Country Managers' },
            { key: 'state-manager', label: 'State Managers' },
            { key: 'bd-leader', label: 'BD Leaders' },
            { key: 'bd', label: 'BDs' },
            { key: 'agency', label: 'Agencies' },
            { key: 'host', label: 'Hosts' },
        ],
    },
    'country-manager': {
        title: 'Country Manager List',
        subtitle: 'Manage Country Managers, view State Managers, BD Leaders, BDs, Agencies & Hosts under each country manager.',
        gradient: 'from-blue-400 to-indigo-400',
        createHref: '/country-managers/create',
        createLabel: 'Create Country Manager',
        showRegionColumn: true,
        showAgencyCodeColumn: false,
        allowResetPassword: true,
        allowDelete: true,
        downlineTabs: [
            { key: 'all', label: 'All Under' },
            { key: 'state-manager', label: 'State Managers' },
            { key: 'bd-leader', label: 'BD Leaders' },
            { key: 'bd', label: 'BDs' },
            { key: 'agency', label: 'Agencies' },
            { key: 'host', label: 'Hosts' },
        ],
    },
    'state-manager': {
        title: 'State Manager List',
        subtitle: 'Manage State Managers, inspect BD Leaders, BDs, Agencies & Hosts under each state manager & track revenue.',
        gradient: 'from-cyan-400 to-teal-400',
        createHref: '/state-managers/create',
        createLabel: 'Create State Manager',
        showRegionColumn: true,
        showAgencyCodeColumn: false,
        allowResetPassword: true,
        allowDelete: true,
        downlineTabs: [
            { key: 'all', label: 'All Under' },
            { key: 'bd-leader', label: 'BD Leaders' },
            { key: 'bd', label: 'BDs' },
            { key: 'agency', label: 'Agencies' },
            { key: 'host', label: 'Hosts' },
        ],
    },
    'bd-leader': {
        title: 'BD Leader List',
        subtitle: 'Manage BD Leaders, review all BDs, Agencies & Hosts working under them with real-time performance stats.',
        gradient: 'from-amber-400 to-orange-400',
        createHref: '/bd-leaders/create',
        createLabel: 'Create BD Leader',
        showRegionColumn: true,
        showAgencyCodeColumn: false,
        allowResetPassword: true,
        allowDelete: true,
        downlineTabs: [
            { key: 'all', label: 'All Under' },
            { key: 'bd', label: 'BDs' },
            { key: 'agency', label: 'Agencies' },
            { key: 'host', label: 'Hosts' },
        ],
    },
    bd: {
        title: 'BD List',
        subtitle: 'Manage Business Development officers, view Agencies & Hosts onboarded by each BD & track performance.',
        gradient: 'from-sky-400 to-blue-400',
        createHref: '/bds/create',
        createLabel: 'Create BD',
        showRegionColumn: true,
        showAgencyCodeColumn: false,
        allowResetPassword: true,
        allowDelete: false,
        downlineTabs: [
            { key: 'all', label: 'All Under' },
            { key: 'agency', label: 'Agencies' },
            { key: 'host', label: 'Hosts' },
        ],
    },
    agency: {
        title: 'Agency List',
        subtitle: 'Manage Agencies, inspect Agency codes, commission tiers, all Hosts under each agency & live Beans performance.',
        gradient: 'from-fuchsia-400 to-purple-400',
        createHref: '/agencies/add',
        createLabel: 'Add Agency',
        showRegionColumn: false,
        showAgencyCodeColumn: true,
        allowResetPassword: true,
        allowDelete: false,
        downlineTabs: [
            { key: 'all', label: 'All Under' },
            { key: 'host', label: 'Hosts' },
        ],
    },
};

const ROLE_LABELS: Record<string, string> = {
    'super-admin': 'Super Admin',
    admin: 'Admin',
    'country-manager': 'Country Manager',
    'state-manager': 'State Manager',
    'bd-leader': 'BD Leader',
    bd: 'BD',
    agency: 'Agency',
    host: 'Host',
    user: 'User',
};

const ALL_DRILL_TABS = [
    { key: 'all', label: 'All Under' },
    { key: 'admin', label: 'Admins' },
    { key: 'country-manager', label: 'Country Managers' },
    { key: 'state-manager', label: 'State Managers' },
    { key: 'bd-leader', label: 'BD Leaders' },
    { key: 'bd', label: 'BDs' },
    { key: 'agency', label: 'Agencies' },
    { key: 'host', label: 'Hosts' },
];

export default function UnifiedRoleListPage({ roleKey }: { roleKey: UnifiedRoleKey }) {
    const config = ROLE_CONFIGS[roleKey];
    const { user: currentUser } = useAuth();
    const canonicalUserRole = normalizeRbacRole(currentUser?.role || 'user');
    const isOwner = canonicalUserRole === 'owner';
    const canCreateRole = Boolean(config.createHref && isRouteAllowed(canonicalUserRole, config.createHref));
    const canPromoteOrTransfer = canonicalUserRole === 'owner' || canonicalUserRole === 'operator';

    const [members, setMembers] = useState<any[]>([]);
    const [stats, setStats] = useState({ total: 0, active: 0, suspended: 0, online: 0, totalBeans: 0, totalDiamonds: 0 });
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);

    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [regionFilter, setRegionFilter] = useState('');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    // Selected Member Drawer + Recursive Drill-Down Stack
    const [drillStack, setDrillStack] = useState<Array<{ id: string; name: string; roleLabel: string }>>([]);
    const [drawerTab, setDrawerTab] = useState<'overview' | 'downline' | 'performance'>('downline');
    const [downlineLoading, setDownlineLoading] = useState(false);
    const [downlineData, setDownlineData] = useState<any>(null);
    const [downlineRoleFilter, setDownlineRoleFilter] = useState('all');
    const [downlineSearch, setDownlineSearch] = useState('');

    // Password reset modal
    const [resetPasswordText, setResetPasswordText] = useState('');

    const fetchList = useCallback(async () => {
        setLoading(true);
        try {
            const res = await apiClient.get(`/api/admin/roles/${roleKey}/list`, {
                search,
                status: statusFilter,
                region: regionFilter,
                page,
                limit: 15,
            });
            if (res.success && res.data) {
                setMembers(res.data.members || []);
                setStats(res.data.stats || { total: 0, active: 0, suspended: 0, online: 0, totalBeans: 0, totalDiamonds: 0 });
                setTotalPages(res.data.totalPages || 1);
            } else {
                toast.error(res.message || `Failed to load ${config.title}`);
            }
        } catch (err: any) {
            toast.error(err?.message || `Error loading ${config.title}`);
        } finally {
            setLoading(false);
        }
    }, [roleKey, search, statusFilter, regionFilter, page, config.title]);

    useEffect(() => {
        fetchList();
    }, [fetchList]);

    const currentMemberInDrawer = drillStack.length > 0 ? drillStack[drillStack.length - 1] : null;
    const [promoteTransferState, setPromoteTransferState] = useState<{
        open: boolean;
        mode: 'role' | 'transfer';
        target: PromoteTransferTarget | null;
    }>({ open: false, mode: 'role', target: null });

    const openMemberPromoteTransfer = (m: any, mode: 'role' | 'transfer') => {
        setPromoteTransferState({
            open: true,
            mode,
            target: {
                kind: 'member',
                id: String(m._id),
                name: m.name || 'Member',
                currentRole: String(m.role || m.roleBucket || roleKey),
                userId: m.userId,
            },
        });
    };

    const fetchDownline = useCallback(async (memberId: string, roleFilterVal = 'all', searchVal = '') => {
        setDownlineLoading(true);
        try {
            const res = await apiClient.get(`/api/admin/roles/member/${memberId}/downline`, {
                roleFilter: roleFilterVal,
                search: searchVal,
            });
            if (res.success && res.data) {
                setDownlineData(res.data);
            } else {
                toast.error(res.message || 'Could not load subordinate team');
            }
        } catch (err: any) {
            toast.error(err?.message || 'Error loading team downline');
        } finally {
            setDownlineLoading(false);
        }
    }, []);

    useEffect(() => {
        if (currentMemberInDrawer?.id) {
            fetchDownline(currentMemberInDrawer.id, downlineRoleFilter, downlineSearch);
        }
    }, [currentMemberInDrawer?.id, downlineRoleFilter, downlineSearch, fetchDownline]);

    const openMemberDrawer = (m: any, tab: 'overview' | 'downline' | 'performance' = 'downline') => {
        setDrillStack([{ id: String(m._id), name: m.name || 'Member', roleLabel: ROLE_LABELS[m.roleBucket] || m.role || config.title }]);
        setDrawerTab(tab);
        setDownlineRoleFilter('all');
        setDownlineSearch('');
    };

    const drillIntoSubordinate = (sub: any) => {
        setDrillStack((prev) => [
            ...prev,
            { id: String(sub._id), name: sub.name || 'Member', roleLabel: ROLE_LABELS[sub.roleBucket] || sub.role },
        ]);
        setDownlineRoleFilter('all');
        setDownlineSearch('');
    };

    const handleToggleBlock = async (m: any) => {
        setActionLoading(true);
        try {
            const res = await apiClient.patch(`/api/admin/roles/member/${m._id}/toggle-block`);
            if (res.success) {
                toast.success(res.message || 'Status updated');
                fetchList();
                if (currentMemberInDrawer?.id === String(m._id)) {
                    fetchDownline(String(m._id), downlineRoleFilter, downlineSearch);
                }
            } else {
                toast.error(res.message || 'Failed to update status');
            }
        } catch (err: any) {
            toast.error(err?.message || 'Status update failed');
        } finally {
            setActionLoading(false);
        }
    };

    const handleResetPassword = async (m: any) => {
        setActionLoading(true);
        try {
            const res = await apiClient.post(`/api/admin/roles/member/${m._id}/reset-password`);
            if (res.success && res.data?.newPassword) {
                setResetPasswordText(res.data.newPassword);
                toast.success('New temporary password generated!');
            } else {
                toast.error(res.message || 'Failed to reset password');
            }
        } catch (err: any) {
            toast.error(err?.message || 'Password reset error');
        } finally {
            setActionLoading(false);
        }
    };

    const handleDelete = async (m: any) => {
        if (!confirm(`Delete ${m.name} (ID: ${m.userId})? This will deactivate the account.`)) return;
        setActionLoading(true);
        try {
            const res = await apiClient.delete(`/api/admin/roles/member/${m._id}`);
            if (res.success) {
                toast.success('Account removed');
                setDrillStack([]);
                fetchList();
            } else {
                toast.error(res.message || 'Delete failed');
            }
        } catch (err: any) {
            toast.error(err?.message || 'Delete error');
        } finally {
            setActionLoading(false);
        }
    };

    const activeTabsForDrawer =
        drillStack.length <= 1
            ? config.downlineTabs
            : ALL_DRILL_TABS.filter((t) => t.key === 'all' || (downlineData?.roleCounts?.[t.key] || 0) > 0);

    return (
        <div className="space-y-6 pb-10">
            {/* Header */}
            <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                    <h2 className={`text-3xl font-bold tracking-tight bg-gradient-to-r ${config.gradient} bg-clip-text text-transparent`}>
                        {config.title}
                    </h2>
                    <p className="text-muted-foreground text-sm mt-1">{config.subtitle}</p>
                </div>
                <div className="flex items-center gap-2">
                    {config.createHref && canCreateRole ? (
                        <Link href={config.createHref}>
                            <Button size="sm" className="gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white">
                                <Plus className="h-4 w-4" />
                                {config.createLabel}
                            </Button>
                        </Link>
                    ) : null}
                    <Button variant="outline" size="sm" onClick={fetchList} className="gap-2">
                        <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
                    </Button>
                </div>
            </div>

            {/* KPI Cards (Matching Super Admin List) */}
            <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
                <Card className="glass-card">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-xs font-medium text-muted-foreground">Total {config.title.replace(' List', 's')}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-white">{stats.total.toLocaleString()}</div>
                        <p className="text-[11px] text-emerald-400 mt-1">{stats.online} online now</p>
                    </CardContent>
                </Card>

                <Card className="glass-card">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-xs font-medium text-muted-foreground">Active Accounts</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-emerald-400">{stats.active.toLocaleString()}</div>
                        <p className="text-[11px] text-slate-400 mt-1">Operational &amp; verified</p>
                    </CardContent>
                </Card>

                <Card className="glass-card">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-xs font-medium text-muted-foreground">Suspended</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-rose-400">{stats.suspended.toLocaleString()}</div>
                        <p className="text-[11px] text-slate-400 mt-1">Blocked accounts</p>
                    </CardContent>
                </Card>

                <Card className="glass-card">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-xs font-medium text-muted-foreground">Total Beans / Diamonds</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-xl font-bold text-amber-400">🫘 {stats.totalBeans.toLocaleString()}</div>
                        <p className="text-[11px] text-cyan-400 mt-1">💎 {stats.totalDiamonds.toLocaleString()} Diamonds</p>
                    </CardContent>
                </Card>
            </div>

            {/* Filters Bar */}
            <Card className="glass-card p-4 flex flex-col md:flex-row gap-3">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search by Name, User ID, Email, Phone, Referral Code..."
                        value={search}
                        onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                        className="pl-9"
                    />
                </div>
                {config.showRegionColumn ? (
                    <Input
                        placeholder="Filter by Country / State / District..."
                        value={regionFilter}
                        onChange={(e) => { setRegionFilter(e.target.value); setPage(1); }}
                        className="md:w-64"
                    />
                ) : null}
                <select
                    className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={statusFilter}
                    onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                >
                    <option value="all">All Status</option>
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                </select>
            </Card>

            {/* Enterprise Table */}
            <Card className="glass-card overflow-hidden">
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Account &amp; ID</TableHead>
                                <TableHead>Contact</TableHead>
                                {config.showRegionColumn ? <TableHead>Region</TableHead> : null}
                                {config.showAgencyCodeColumn ? <TableHead>Agency Code &amp; Rate</TableHead> : null}
                                <TableHead>Under Team</TableHead>
                                <TableHead>Performance</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                                        <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2 text-indigo-400" />
                                        Loading {config.title}...
                                    </TableCell>
                                </TableRow>
                            ) : members.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                                        No accounts found in {config.title}.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                members.map((m) => (
                                    <TableRow key={m._id} className="hover:bg-slate-800/40">
                                        <TableCell>
                                            <div className="flex items-center gap-3">
                                                {m.image ? (
                                                    <img src={m.image} alt="" className="w-9 h-9 rounded-full object-cover border border-slate-700" />
                                                ) : (
                                                    <div className="w-9 h-9 rounded-full bg-indigo-600 text-white font-bold text-xs flex items-center justify-center">
                                                        {String(m.name || 'U').slice(0, 2).toUpperCase()}
                                                    </div>
                                                )}
                                                <div>
                                                    <p className="font-bold text-sm text-white flex items-center gap-1.5">
                                                        {m.name || 'Unnamed'}
                                                        {m.isOnline ? <span className="w-2 h-2 rounded-full bg-emerald-400" /> : null}
                                                    </p>
                                                    <p className="text-xs font-mono text-cyan-400">
                                                        ID: {m.userId} {m.referralCode ? `• Ref: ${m.referralCode}` : ''}
                                                    </p>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-xs">
                                            <div className="flex items-center gap-1 text-slate-300"><Mail className="w-3 h-3 text-slate-500" /> {m.email || '—'}</div>
                                            <div className="flex items-center gap-1 text-slate-400 mt-0.5"><Phone className="w-3 h-3 text-slate-500" /> {m.phoneNumber || '—'}</div>
                                        </TableCell>
                                        {config.showRegionColumn ? (
                                            <TableCell className="text-xs text-slate-300">
                                                <div className="flex items-center gap-1">
                                                    <MapPin className="w-3 h-3 text-indigo-400 shrink-0" />
                                                    <span>{[m.district, m.state, m.countryName].filter(Boolean).join(', ') || '—'}</span>
                                                </div>
                                            </TableCell>
                                        ) : null}
                                        {config.showAgencyCodeColumn ? (
                                            <TableCell className="text-xs">
                                                <div className="font-mono font-bold text-purple-300">{m.agencyInfo?.code || `AGY-${m.userId}`}</div>
                                                <div className="text-slate-400">{m.agencyInfo?.commissionRate || 15}% Commission</div>
                                            </TableCell>
                                        ) : null}
                                        <TableCell>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => openMemberDrawer(m, 'downline')}
                                                className="h-7 text-xs gap-1.5 border-indigo-500/40 text-indigo-300 hover:bg-indigo-500/20"
                                            >
                                                <Users className="w-3.5 h-3.5" />
                                                {m.directTeamCount || 0} Direct • View Under
                                            </Button>
                                        </TableCell>
                                        <TableCell className="text-xs">
                                            <div className="font-bold text-amber-400">🫘 {(m.beans || 0).toLocaleString()}</div>
                                            <div className="text-cyan-400">💎 {(m.diamonds || 0).toLocaleString()}</div>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant={m.isBlocked ? 'destructive' : 'default'} className={m.isBlocked ? '' : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'}>
                                                {m.isBlocked ? 'Suspended' : 'Active'}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="inline-flex items-center gap-1.5">
                                                <Button size="sm" variant="outline" className="h-7 px-2 text-xs gap-1" onClick={() => openMemberDrawer(m, 'performance')} title="View Team & Performance">
                                                    <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                                                    Perf
                                                </Button>
                                                <Button size="sm" variant="outline" className="h-7 px-2" onClick={() => openMemberDrawer(m, 'overview')} title="View Details">
                                                    <Eye className="w-3.5 h-3.5" />
                                                </Button>
                                                {canPromoteOrTransfer ? (
                                                    <>
                                                        <Button size="sm" variant="outline" className="h-7 px-2 border-amber-500/30 text-amber-400 hover:bg-amber-500/15" onClick={() => openMemberPromoteTransfer(m, 'role')} title="Promote / Downgrade Role">
                                                            <ArrowUpDown className="w-3.5 h-3.5" />
                                                        </Button>
                                                        <Button size="sm" variant="outline" className="h-7 px-2 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/15" onClick={() => openMemberPromoteTransfer(m, 'transfer')} title="Transfer Under Higher Role">
                                                            <ArrowRightLeft className="w-3.5 h-3.5" />
                                                        </Button>
                                                    </>
                                                ) : null}
                                                <Button size="sm" variant="outline" className="h-7 px-2" disabled={actionLoading} onClick={() => handleToggleBlock(m)} title={m.isBlocked ? 'Activate' : 'Suspend'}>
                                                    {m.isBlocked ? <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> : <Ban className="w-3.5 h-3.5 text-amber-400" />}
                                                </Button>
                                                {config.allowResetPassword ? (
                                                    <Button size="sm" variant="outline" className="h-7 px-2" disabled={actionLoading} onClick={() => handleResetPassword(m)} title="Reset Password">
                                                        <Key className="w-3.5 h-3.5 text-sky-400" />
                                                    </Button>
                                                ) : null}
                                                {config.allowDelete && isOwner ? (
                                                    <Button size="sm" variant="outline" className="h-7 px-2 border-rose-500/30 text-rose-400 hover:bg-rose-500/10" disabled={actionLoading} onClick={() => handleDelete(m)} title="Delete">
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </Button>
                                                ) : null}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>

                {/* Pagination */}
                <div className="flex items-center justify-between p-4 border-t border-slate-800 text-xs text-slate-400">
                    <span>Page {page} of {totalPages}</span>
                    <div className="flex items-center gap-2">
                        <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                            <ChevronLeft className="w-4 h-4" />
                        </Button>
                        <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                            <ChevronRight className="w-4 h-4" />
                        </Button>
                    </div>
                </div>
            </Card>

            {/* SLIDE-OVER DRAWER: Member Details, Recursive Under-Role Directory & Live Performance */}
            {currentMemberInDrawer ? (
                <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex justify-end">
                    <div className="w-full max-w-3xl bg-slate-950 border-l border-slate-800 h-full flex flex-col overflow-hidden">
                        {/* Drawer Header + Drill-down Breadcrumb */}
                        <div className="p-5 border-b border-slate-800 space-y-3 bg-slate-900/90">
                            <div className="flex items-center justify-between">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h3 className="text-lg font-extrabold text-white">{currentMemberInDrawer.name}</h3>
                                        <Badge className="bg-indigo-500/20 text-indigo-300 border-indigo-500/30 text-[10px]">
                                            {currentMemberInDrawer.roleLabel}
                                        </Badge>
                                    </div>
                                    <p className="text-xs text-slate-400 mt-0.5">
                                        ID: {downlineData?.member?.userId || '—'} • {downlineData?.member?.email || ''}
                                    </p>
                                </div>
                                <button type="button" onClick={() => setDrillStack([])} className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            {/* Hierarchy Breadcrumb Trail */}
                            {drillStack.length > 1 ? (
                                <div className="flex items-center flex-wrap gap-1.5 text-xs bg-slate-950/90 px-3 py-2 rounded-xl border border-slate-800">
                                    {drillStack.map((crumb, idx) => (
                                        <React.Fragment key={`${crumb.id}-${idx}`}>
                                            {idx > 0 ? <ArrowRight className="w-3 h-3 text-slate-500" /> : null}
                                            <button
                                                type="button"
                                                onClick={() => setDrillStack((prev) => prev.slice(0, idx + 1))}
                                                className={`font-semibold ${idx === drillStack.length - 1 ? 'text-indigo-400' : 'text-slate-400 hover:text-white'}`}
                                            >
                                                {crumb.name} ({crumb.roleLabel})
                                            </button>
                                        </React.Fragment>
                                    ))}
                                </div>
                            ) : null}

                            {/* Drawer Tabs */}
                            <div className="flex gap-2">
                                {[
                                    { key: 'downline', label: `Under Roles (${downlineData?.performance?.totalTeamMembers ?? 0})`, icon: Users },
                                    { key: 'performance', label: 'Performance', icon: TrendingUp },
                                    { key: 'overview', label: 'Overview & Actions', icon: Shield },
                                ].map((t) => {
                                    const IconComp = t.icon;
                                    const active = drawerTab === t.key;
                                    return (
                                        <button
                                            key={t.key}
                                            type="button"
                                            onClick={() => setDrawerTab(t.key as any)}
                                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                                                active
                                                    ? 'bg-indigo-600 text-white shadow-md'
                                                    : 'bg-slate-800/80 text-slate-400 hover:text-white'
                                            }`}
                                        >
                                            <IconComp className="w-3.5 h-3.5" />
                                            {t.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Drawer Body */}
                        <div className="flex-1 overflow-y-auto p-5 space-y-5">
                            {downlineLoading && !downlineData ? (
                                <div className="py-16 text-center text-slate-400">
                                    <Loader2 className="w-7 h-7 animate-spin mx-auto mb-2 text-indigo-400" />
                                    Loading team hierarchy &amp; live performance...
                                </div>
                            ) : drawerTab === 'downline' ? (
                                <>
                                    {/* Role Filter Pills (Filter ANY role under this member!) */}
                                    <div className="flex flex-wrap gap-1.5">
                                        {activeTabsForDrawer.map((tab) => {
                                            const cnt = downlineData?.roleCounts?.[tab.key] ?? 0;
                                            const active = downlineRoleFilter === tab.key;
                                            return (
                                                <button
                                                    key={tab.key}
                                                    type="button"
                                                    onClick={() => setDownlineRoleFilter(tab.key)}
                                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                                                        active
                                                            ? 'bg-indigo-600 border-indigo-500 text-white'
                                                            : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                                                    }`}
                                                >
                                                    {tab.label} ({cnt})
                                                </button>
                                            );
                                        })}
                                    </div>

                                    {/* Search Subordinate */}
                                    <div className="relative">
                                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                        <Input
                                            placeholder="Search under-role member by name, ID, phone, state..."
                                            value={downlineSearch}
                                            onChange={(e) => setDownlineSearch(e.target.value)}
                                            className="pl-9 bg-slate-900 border-slate-800"
                                        />
                                    </div>

                                    {/* Subordinates List Table */}
                                    {downlineLoading ? (
                                        <div className="py-10 text-center text-slate-400 text-xs">Refreshing...</div>
                                    ) : (downlineData?.subordinates || []).length === 0 ? (
                                        <div className="py-12 text-center rounded-2xl border border-dashed border-slate-800 text-slate-400 text-sm">
                                            No subordinate members found in this role filter.
                                        </div>
                                    ) : (
                                        <div className="space-y-2.5">
                                            {(downlineData.subordinates || []).map((sub: any) => (
                                                <div
                                                    key={sub._id}
                                                    className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-indigo-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                                >
                                                    <div className="flex items-center gap-3 min-w-0">
                                                        {sub.image ? (
                                                            <img src={sub.image} alt="" className="w-9 h-9 rounded-full object-cover border border-slate-700" />
                                                        ) : (
                                                            <div className="w-9 h-9 rounded-full bg-slate-800 text-indigo-300 font-bold text-xs flex items-center justify-center">
                                                                {String(sub.name || 'U').slice(0, 2).toUpperCase()}
                                                            </div>
                                                        )}
                                                        <div className="min-w-0">
                                                            <div className="flex items-center gap-2 flex-wrap">
                                                                <span className="font-bold text-sm text-white truncate">{sub.name}</span>
                                                                <Badge className="text-[10px] bg-indigo-500/20 text-indigo-300 border-indigo-500/30">
                                                                    {ROLE_LABELS[sub.roleBucket] || sub.role}
                                                                </Badge>
                                                                <span className="text-[10px] font-mono text-slate-400">L{sub.depth}</span>
                                                            </div>
                                                            <p className="text-xs text-slate-400 mt-0.5">
                                                                ID: {sub.userId} {sub.phoneNumber ? `• ${sub.phoneNumber}` : ''} {sub.state ? `• ${sub.state}` : ''}
                                                            </p>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-3 justify-between sm:justify-end">
                                                        <div className="text-right text-xs">
                                                            <div className="font-bold text-amber-400">🫘 {(sub.beans || 0).toLocaleString()}</div>
                                                            <div className="text-cyan-400">💎 {(sub.diamonds || 0).toLocaleString()}</div>
                                                        </div>
                                                        {sub.roleBucket !== 'host' && sub.roleBucket !== 'user' ? (
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                onClick={() => drillIntoSubordinate(sub)}
                                                                className="h-8 text-xs gap-1 border-indigo-500/40 text-indigo-300 hover:bg-indigo-600 hover:text-white"
                                                            >
                                                                Drill Down <ArrowRight className="w-3 h-3" />
                                                            </Button>
                                                        ) : (
                                                            <Badge className={sub.isBlocked ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/20 text-emerald-300'}>
                                                                {sub.isBlocked ? 'Blocked' : sub.isOnline ? 'Online' : 'Active'}
                                                            </Badge>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </>
                            ) : drawerTab === 'performance' ? (
                                <div className="space-y-5">
                                    {/* Top Team Performance KPIs */}
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                        {[
                                            { label: 'Team Beans', val: `🫘 ${(downlineData?.performance?.totalTeamBeans || 0).toLocaleString()}`, color: 'text-amber-400' },
                                            { label: 'Team Diamonds', val: `💎 ${(downlineData?.performance?.totalTeamDiamonds || 0).toLocaleString()}`, color: 'text-cyan-400' },
                                            { label: 'Total Hosts', val: (downlineData?.performance?.totalTeamHosts || 0).toLocaleString(), color: 'text-emerald-400' },
                                            { label: 'Online Now', val: `${downlineData?.performance?.onlineNow || 0} / ${downlineData?.performance?.totalTeamMembers || 0}`, color: 'text-indigo-400' },
                                        ].map((kpi) => (
                                            <div key={kpi.label} className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                                                <p className="text-[11px] text-slate-400">{kpi.label}</p>
                                                <p className={`text-lg font-black mt-1 ${kpi.color}`}>{kpi.val}</p>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Role-by-Role Performance Breakdown */}
                                    <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
                                        <div className="flex items-center gap-2 text-sm font-bold text-white">
                                            <Layers className="w-4 h-4 text-indigo-400" />
                                            Performance by Subordinate Role
                                        </div>
                                        {(downlineData?.performance?.roleBreakdown || []).length === 0 ? (
                                            <p className="text-xs text-slate-400 py-4 text-center">No subordinate performance data yet.</p>
                                        ) : (
                                            (downlineData.performance.roleBreakdown || []).map((row: any) => {
                                                const maxBeans = Math.max(1, downlineData.performance.totalTeamBeans || 1);
                                                const pct = Math.min(100, Math.round((row.beans / maxBeans) * 100));
                                                return (
                                                    <div key={row.roleKey} className="space-y-1.5 p-3 rounded-xl bg-slate-950 border border-slate-800">
                                                        <div className="flex items-center justify-between text-xs">
                                                            <div className="flex items-center gap-2">
                                                                <span className="font-bold text-white">{ROLE_LABELS[row.roleKey] || row.roleKey}</span>
                                                                <Badge className="text-[10px] bg-slate-800 text-slate-300">
                                                                    {row.count} members ({row.active} active)
                                                                </Badge>
                                                            </div>
                                                            <div className="flex items-center gap-3 font-mono">
                                                                <span className="text-amber-400 font-bold">🫘 {row.beans.toLocaleString()}</span>
                                                                <span className="text-cyan-400">💎 {row.diamonds.toLocaleString()}</span>
                                                            </div>
                                                        </div>
                                                        <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                                                            <div className="h-full bg-gradient-to-r from-indigo-500 to-emerald-400 rounded-full" style={{ width: `${Math.max(4, pct)}%` }} />
                                                        </div>
                                                    </div>
                                                );
                                            })
                                        )}
                                    </div>
                                </div>
                            ) : (
                                /* Overview & Quick Actions Tab */
                                <div className="space-y-4">
                                    <div className="grid grid-cols-2 gap-3 text-xs">
                                        {[
                                            ['User ID', downlineData?.member?.userId],
                                            ['Role', ROLE_LABELS[downlineData?.member?.roleBucket] || downlineData?.member?.role],
                                            ['Email', downlineData?.member?.email || '—'],
                                            ['Phone', downlineData?.member?.phoneNumber || '—'],
                                            ['Referral Code', downlineData?.member?.referralCode || downlineData?.member?.specialCode || '—'],
                                            ['Region', [downlineData?.member?.district, downlineData?.member?.state, downlineData?.member?.countryName].filter(Boolean).join(', ') || '—'],
                                            ['Own Beans', `🫘 ${(downlineData?.member?.beans || 0).toLocaleString()}`],
                                            ['Own Diamonds', `💎 ${(downlineData?.member?.diamonds || 0).toLocaleString()}`],
                                        ].map(([k, v]) => (
                                            <div key={String(k)} className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                                                <p className="text-[10px] text-slate-400 uppercase">{k}</p>
                                                <p className="text-slate-100 font-bold mt-1">{String(v ?? '—')}</p>
                                            </div>
                                        ))}
                                    </div>

                                    {Array.isArray(downlineData?.member?.memberDocuments) && downlineData.member.memberDocuments.length > 0 ? (
                                        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
                                            <p className="text-xs font-bold text-cyan-300">
                                                Uploaded KYC &amp; Identity Documents ({downlineData.member.memberDocuments.length})
                                            </p>
                                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                                                {downlineData.member.memberDocuments.map((doc: any, idx: number) => {
                                                    const kind = documentFileType(doc.url, doc.label).kind;
                                                    return (
                                                        <a
                                                            key={`${doc.url}-${idx}`}
                                                            href={doc.url}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="p-2 rounded-xl bg-slate-950 border border-slate-800 hover:border-cyan-500/50 transition-colors space-y-1.5 block text-center"
                                                        >
                                                            <p className="text-[10px] text-slate-300 font-semibold truncate">{doc.label}</p>
                                                            {kind === 'image' ? (
                                                                <img src={doc.url} alt={doc.label} className="w-full h-24 object-cover rounded-lg" />
                                                            ) : (
                                                                <div className="h-24 flex items-center justify-center text-xs text-cyan-300 font-semibold">
                                                                    Open Document
                                                                </div>
                                                            )}
                                                        </a>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    ) : null}

                                    {downlineData?.member ? (
                                        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800">
                                            {canPromoteOrTransfer ? (
                                                <>
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        className="border-amber-500/40 text-amber-300"
                                                        onClick={() => openMemberPromoteTransfer(downlineData.member, 'role')}
                                                    >
                                                        <ArrowUpDown className="w-3.5 h-3.5 mr-1.5" /> Promote / Downgrade
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        className="border-emerald-500/40 text-emerald-300"
                                                        onClick={() => openMemberPromoteTransfer(downlineData.member, 'transfer')}
                                                    >
                                                        <ArrowRightLeft className="w-3.5 h-3.5 mr-1.5" /> Transfer Under Higher Role
                                                    </Button>
                                                </>
                                            ) : null}
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => handleToggleBlock(downlineData.member)}
                                                disabled={actionLoading}
                                            >
                                                {downlineData.member.isBlocked ? 'Activate Account' : 'Suspend Account'}
                                            </Button>
                                            {config.allowResetPassword ? (
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => handleResetPassword(downlineData.member)}
                                                    disabled={actionLoading}
                                                >
                                                    <Key className="w-3.5 h-3.5 mr-1.5" /> Reset Password
                                                </Button>
                                            ) : null}
                                            {config.allowDelete && isOwner ? (
                                                <Button
                                                    size="sm"
                                                    variant="destructive"
                                                    onClick={() => handleDelete(downlineData.member)}
                                                    disabled={actionLoading}
                                                >
                                                    <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Delete Account
                                                </Button>
                                            ) : null}
                                        </div>
                                    ) : null}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            ) : null}

            {/* Reset Password Result Dialog */}
            {resetPasswordText ? (
                <div className="fixed inset-0 z-[60] bg-black/75 flex items-center justify-center p-4">
                    <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 p-6 space-y-4">
                        <h3 className="text-lg font-bold text-white flex items-center gap-2">
                            <Award className="w-5 h-5 text-emerald-400" /> Temporary Password Generated
                        </h3>
                        <p className="text-xs text-slate-400">Share this one-time password securely with the member:</p>
                        <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-emerald-400 font-bold">
                            <span>{resetPasswordText}</span>
                            <button
                                type="button"
                                onClick={() => { navigator.clipboard.writeText(resetPasswordText); toast.success('Password copied!'); }}
                                className="p-1.5 rounded-lg bg-slate-800 text-slate-200 hover:text-white"
                            >
                                <Copy className="w-4 h-4" />
                            </button>
                        </div>
                        <Button className="w-full" onClick={() => setResetPasswordText('')}>Done</Button>
                    </div>
                </div>
            ) : null}

            <PromoteTransferModal
                isOpen={promoteTransferState.open}
                initialMode={promoteTransferState.mode}
                target={promoteTransferState.target}
                onClose={() => setPromoteTransferState({ open: false, mode: 'role', target: null })}
                onCompleted={() => {
                    fetchList();
                    if (currentMemberInDrawer?.id) {
                        fetchDownline(currentMemberInDrawer.id, downlineRoleFilter, downlineSearch);
                    }
                }}
            />
        </div>
    );
}
