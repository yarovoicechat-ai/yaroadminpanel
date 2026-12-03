'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/Table";
import {
    Search, Award, Briefcase, Mic, Coins, ShieldCheck,
    RefreshCw, CheckCircle2, XCircle, Loader2, UserCheck, Lock, ExternalLink
} from "lucide-react";
import { toast } from 'sonner';
import { apiClient } from '@/lib/apiClient';

interface AppAccessUser {
    _id: string;
    userId: number;
    meethiId?: string;
    uniqueId?: string;
    customDisplayId?: string;
    name: string;
    userName?: string;
    avatar?: string;
    image?: string;
    role: string;
    isAgency: boolean;
    isBd: boolean;
    isHost: boolean;
    isCoinSeller: boolean;
    sellerCoins?: number;
    canPrivateLive?: boolean;
    createdAt?: string;
}

type AccessType = 'agency' | 'bd' | 'host' | 'coinSeller' | 'privateLive';
type FilterType = 'all' | AccessType;

export default function BdAgencyAccessPage() {
    const [searchQuery, setSearchQuery] = useState('');
    const [filterType, setFilterType] = useState<FilterType>('all');
    const [loading, setLoading] = useState(false);
    const [users, setUsers] = useState<AppAccessUser[]>([]);

    // Specific user lookup card
    const [lookupInput, setLookupInput] = useState('');
    const [lookupLoading, setLookupLoading] = useState(false);
    const [selectedUser, setSelectedUser] = useState<AppAccessUser | null>(null);

    // Action toggle loading tracking
    const [togglingType, setTogglingType] = useState<string | null>(null);

    const fetchUsers = useCallback(async (query = searchQuery, filter = filterType) => {
        setLoading(true);
        try {
            const params: Record<string, string> = {};
            if (query && query.trim()) params.search = query.trim();
            if (filter && filter !== 'all') params.filter = filter;

            const res = await apiClient.get<any>('/api/admin/app-access/users', params);
            const userList = Array.isArray(res?.data)
                ? res.data
                : (Array.isArray(res?.data?.data) ? res.data.data : (Array.isArray(res) ? res : []));
            setUsers(userList);
        } catch (err: any) {
            console.error('Error fetching app access users:', err);
            toast.error(err?.message || 'Could not load users list');
        } finally {
            setLoading(false);
        }
    }, [searchQuery, filterType]);

    useEffect(() => {
        fetchUsers();
    }, [fetchUsers]);

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        fetchUsers(searchQuery, filterType);
    };

    const handleLookupUser = async (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        const term = lookupInput.trim();
        if (!term) {
            toast.error('Please enter a User ID, Yaro ID, or Name to search');
            return;
        }

        setLookupLoading(true);
        try {
            const res = await apiClient.get<any>('/api/admin/app-access/users', { search: term });
            const userList = Array.isArray(res?.data)
                ? res.data
                : (Array.isArray(res?.data?.data) ? res.data.data : (Array.isArray(res) ? res : []));

            if (userList.length > 0) {
                setSelectedUser(userList[0]);
                toast.success(`Found user: ${userList[0].name || userList[0].userName || userList[0].userId}`);
            } else {
                setSelectedUser(null);
                toast.error('User not found. Check the ID and try again.');
            }
        } catch (err: any) {
            toast.error(err?.message || 'Failed to search user');
        } finally {
            setLookupLoading(false);
        }
    };

    const fieldMap: Record<AccessType, keyof AppAccessUser> = {
        agency: 'isAgency',
        bd: 'isBd',
        host: 'isHost',
        coinSeller: 'isCoinSeller',
        privateLive: 'canPrivateLive',
    };

    const handleToggleAccess = async (userId: number | string, type: AccessType, currentStatus: boolean) => {
        const nextStatus = !currentStatus;
        const key = `${userId}-${type}`;
        setTogglingType(key);

        try {
            const res = await apiClient.post<any>('/api/admin/app-access/toggle', {
                userId,
                type,
                enabled: nextStatus,
            });

            if (res?.success || res?.data?.success) {
                toast.success(res?.message || res?.data?.message || 'Access updated successfully');
                const field = fieldMap[type];

                if (selectedUser && String(selectedUser.userId) === String(userId)) {
                    setSelectedUser({
                        ...selectedUser,
                        [field]: nextStatus,
                    });
                }

                setUsers((prev) =>
                    prev.map((u) =>
                        String(u.userId) === String(userId) ? { ...u, [field]: nextStatus } : u
                    )
                );
            } else {
                toast.error(res?.message || res?.data?.message || 'Failed to update access');
            }
        } catch (err: any) {
            toast.error(err?.message || 'Failed to update user access');
        } finally {
            setTogglingType(null);
        }
    };

    const toggleCards: Array<{
        type: AccessType;
        label: string;
        field: keyof AppAccessUser;
        icon: any;
        iconColor: string;
    }> = [
        { type: 'bd', label: 'BD Center', field: 'isBd', icon: Award, iconColor: 'text-amber-500' },
        { type: 'agency', label: 'Agency Center', field: 'isAgency', icon: Briefcase, iconColor: 'text-sky-500' },
        { type: 'host', label: 'Host Center', field: 'isHost', icon: Mic, iconColor: 'text-emerald-500' },
        { type: 'coinSeller', label: 'Coin Seller', field: 'isCoinSeller', icon: Coins, iconColor: 'text-yellow-500' },
        { type: 'privateLive', label: 'Private Live', field: 'canPrivateLive', icon: Lock, iconColor: 'text-purple-500' },
    ];

    const [agencyOptions, setAgencyOptions] = useState({
        isChangeAgencyEnabled: true,
        isBecomeAgencyEnabled: true,
    });
    const [savingOptionKey, setSavingOptionKey] = useState<string | null>(null);

    useEffect(() => {
        apiClient.get<any>('/api/system-config')
            .then((res) => {
                const cfg = res?.data?.data || res?.data || {};
                setAgencyOptions({
                    isChangeAgencyEnabled: cfg.isChangeAgencyEnabled ?? true,
                    isBecomeAgencyEnabled: cfg.isBecomeAgencyEnabled ?? true,
                });
            })
            .catch(() => {});
    }, []);

    const handleToggleAgencyOption = async (feature: 'changeAgency' | 'becomeAgency', nextEnabled: boolean) => {
        try {
            setSavingOptionKey(feature);
            const res = await apiClient.post<any>('/api/system-config/toggle', {
                feature,
                enabled: nextEnabled,
            });
            if (res?.success || res?.data?.success) {
                setAgencyOptions(prev => ({
                    ...prev,
                    ...(feature === 'changeAgency'
                        ? { isChangeAgencyEnabled: nextEnabled }
                        : { isBecomeAgencyEnabled: nextEnabled }),
                }));
                toast.success(
                    `${feature === 'changeAgency' ? 'Change Agency' : 'Become Agency'} option ${nextEnabled ? 'enabled' : 'hidden'} in Yaro App`
                );
            } else {
                toast.error(res?.message || 'Failed to update option');
            }
        } catch (err: any) {
            toast.error(err?.message || 'Failed to update Join Agency option');
        } finally {
            setSavingOptionKey(null);
        }
    };

    return (
        <div className="space-y-6 p-4 md:p-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-100 flex items-center gap-2">
                        <Briefcase className="h-7 w-7 text-indigo-400" />
                        App Centers Direct Access (BD, Agency, Host & Coin Seller)
                    </h1>
                    <p className="text-sm text-slate-400 mt-1">
                        Kisi bhi User ID ko bina application form aur bina role badle directly BD Center, Agency Center, Host Center, Coin Seller, ya Private Live access dein ya hatayein.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Link href="/recharges/seller">
                        <Button variant="outline" size="sm" className="gap-1.5 border-yellow-500/30 text-yellow-300 hover:bg-yellow-500/10">
                            <Coins className="h-4 w-4" />
                            Top-Up Seller Stock
                            <ExternalLink className="h-3 w-3" />
                        </Button>
                    </Link>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => fetchUsers()}
                        disabled={loading}
                        className="gap-2 border-slate-700"
                    >
                        <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                        Refresh
                    </Button>
                </div>
            </div>

            {/* Join Agency Screen Options Control (Change Agency & Become Agency) */}
            <Card className="border-emerald-500/30 shadow-lg bg-gradient-to-r from-slate-900 via-slate-900 to-emerald-950/30">
                <CardHeader className="pb-3">
                    <CardTitle className="text-base font-semibold text-white flex items-center gap-2">
                        <ShieldCheck className="h-5 w-5 text-emerald-400" />
                        Join Agency Page Options Control (Change Agency / Become Agency)
                    </CardTitle>
                    <CardDescription className="text-slate-400 text-xs">
                        Control whether &quot;Change Agency&quot; and &quot;Become Agency&quot; options are visible inside the Join Agency confirmation page in Yaro App.
                    </CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-800 bg-slate-950/80">
                        <div>
                            <div className="font-semibold text-sm text-slate-100">Change Agency Option</div>
                            <p className="text-xs text-slate-400 mt-0.5">Show or hide Change Agency button in Join Agency page</p>
                        </div>
                        <Button
                            size="sm"
                            variant={agencyOptions.isChangeAgencyEnabled ? 'default' : 'outline'}
                            disabled={savingOptionKey === 'changeAgency'}
                            onClick={() => handleToggleAgencyOption('changeAgency', !agencyOptions.isChangeAgencyEnabled)}
                            className={agencyOptions.isChangeAgencyEnabled ? 'bg-emerald-600 hover:bg-emerald-500 text-white' : 'border-slate-700 text-slate-300'}
                        >
                            {savingOptionKey === 'changeAgency' ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : agencyOptions.isChangeAgencyEnabled ? 'VISIBLE (ON)' : 'HIDDEN (OFF)'}
                        </Button>
                    </div>
                    <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-800 bg-slate-950/80">
                        <div>
                            <div className="font-semibold text-sm text-slate-100">Become Agency Option</div>
                            <p className="text-xs text-slate-400 mt-0.5">Show or hide Become Agency button &amp; application flow</p>
                        </div>
                        <Button
                            size="sm"
                            variant={agencyOptions.isBecomeAgencyEnabled ? 'default' : 'outline'}
                            disabled={savingOptionKey === 'becomeAgency'}
                            onClick={() => handleToggleAgencyOption('becomeAgency', !agencyOptions.isBecomeAgencyEnabled)}
                            className={agencyOptions.isBecomeAgencyEnabled ? 'bg-emerald-600 hover:bg-emerald-500 text-white' : 'border-slate-700 text-slate-300'}
                        >
                            {savingOptionKey === 'becomeAgency' ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : agencyOptions.isBecomeAgencyEnabled ? 'VISIBLE (ON)' : 'HIDDEN (OFF)'}
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* Quick User ID Lookup Card */}
            <Card className="border-indigo-500/30 shadow-lg bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950/30">
                <CardHeader className="pb-3">
                    <CardTitle className="text-base font-semibold text-white flex items-center gap-2">
                        <UserCheck className="h-5 w-5 text-indigo-400" />
                        Assign Any Center to Any User ID (No Form / No Role Change Needed)
                    </CardTitle>
                    <CardDescription className="text-slate-400 text-xs">
                        Enter User ID, Yaro ID, Username, or Name to instantly Grant/Revoke BD Center, Agency Center, Host Center, Coin Seller, or Private Live.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <form onSubmit={handleLookupUser} className="flex gap-2 max-w-md">
                        <Input
                            placeholder="Enter User ID (e.g. 100000001), Yaro ID, or Name"
                            value={lookupInput}
                            onChange={(e) => setLookupInput(e.target.value)}
                            className="bg-slate-950 border-slate-800 text-slate-100"
                        />
                        <Button type="submit" disabled={lookupLoading} className="bg-indigo-600 hover:bg-indigo-500 text-white gap-2">
                            {lookupLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                            Lookup
                        </Button>
                    </form>

                    {/* Found User Action Card */}
                    {selectedUser && (
                        <div className="mt-4 p-4 rounded-xl border border-indigo-500/30 bg-slate-950/90 space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
                                <div className="flex items-center gap-3">
                                    <div className="h-12 w-12 rounded-full overflow-hidden bg-indigo-500/20 flex items-center justify-center font-bold text-indigo-300 text-lg border border-indigo-500/40">
                                        {selectedUser.avatar || selectedUser.image ? (
                                            <img src={selectedUser.avatar || selectedUser.image} alt="" className="h-full w-full object-cover" />
                                        ) : (
                                            selectedUser.name?.charAt(0) || 'U'
                                        )}
                                    </div>
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-bold text-white">{selectedUser.name || 'Unnamed'}</span>
                                            <Badge variant="outline" className="text-xs font-mono border-slate-700 text-slate-300">
                                                ID: {selectedUser.userId || selectedUser.meethiId || selectedUser.uniqueId}
                                            </Badge>
                                            <Badge variant="secondary" className="capitalize text-xs">
                                                Role: {selectedUser.role || 'user'}
                                            </Badge>
                                        </div>
                                        <p className="text-xs text-slate-400 mt-0.5">
                                            Username: {selectedUser.userName || '—'}
                                            {selectedUser.isCoinSeller && (
                                                <span className="ml-2 text-yellow-400 font-semibold">
                                                    • Seller Stock: 🪙 {(selectedUser.sellerCoins || 0).toLocaleString()}
                                                </span>
                                            )}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* 5 Direct Center Toggles */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                                {toggleCards.map((item) => {
                                    const IconComp = item.icon;
                                    const active = Boolean(selectedUser[item.field]);
                                    const busy = togglingType === `${selectedUser.userId}-${item.type}`;
                                    return (
                                        <div
                                            key={item.type}
                                            className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border ${
                                                active
                                                    ? 'bg-emerald-950/25 border-emerald-500/40'
                                                    : 'bg-slate-900/90 border-slate-800'
                                            }`}
                                        >
                                            <div className="min-w-0">
                                                <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5 truncate">
                                                    <IconComp className={`h-3.5 w-3.5 shrink-0 ${item.iconColor}`} />
                                                    <span className="truncate">{item.label}</span>
                                                </div>
                                                <div className={`text-[10px] mt-0.5 ${active ? 'text-emerald-400 font-semibold' : 'text-slate-500'}`}>
                                                    {active ? 'Enabled in App' : 'Disabled'}
                                                </div>
                                            </div>
                                            <Button
                                                size="sm"
                                                variant={active ? 'destructive' : 'default'}
                                                disabled={busy}
                                                onClick={() => handleToggleAccess(selectedUser.userId, item.type, active)}
                                                className={`h-7 text-[11px] px-2.5 gap-1 shrink-0 ${!active ? 'bg-indigo-600 hover:bg-indigo-500 text-white' : ''}`}
                                            >
                                                {busy ? (
                                                    <Loader2 className="h-3 w-3 animate-spin" />
                                                ) : active ? (
                                                    <>
                                                        <XCircle className="h-3 w-3" />
                                                        Off
                                                    </>
                                                ) : (
                                                    <>
                                                        <CheckCircle2 className="h-3 w-3" />
                                                        Give
                                                    </>
                                                )}
                                            </Button>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Privileges Table Card */}
            <Card className="border-slate-800 bg-slate-900/80 shadow-lg">
                <CardHeader className="pb-3 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                    <div>
                        <CardTitle className="text-base font-semibold text-white">Active App Center & Privilege Holders</CardTitle>
                        <CardDescription className="text-slate-400 text-xs">
                            Browse users and toggle BD Center, Agency Center, Host Center, Coin Seller, or Private Live in one click.
                        </CardDescription>
                    </div>

                    {/* Filter and Search */}
                    <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
                        <div className="flex flex-wrap items-center rounded-lg border border-slate-800 p-1 bg-slate-950 gap-1">
                            {([
                                { id: 'all', label: `All (${users.length})` },
                                { id: 'bd', label: 'BD' },
                                { id: 'agency', label: 'Agency' },
                                { id: 'host', label: 'Host' },
                                { id: 'coinSeller', label: 'Coin Seller' },
                                { id: 'privateLive', label: 'Private Live' },
                            ] as Array<{ id: FilterType; label: string }>).map((tab) => (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => { setFilterType(tab.id); fetchUsers(searchQuery, tab.id); }}
                                    className={`px-2.5 py-1 text-xs rounded-md font-semibold transition-colors ${
                                        filterType === tab.id
                                            ? 'bg-indigo-600 text-white shadow-sm'
                                            : 'text-slate-400 hover:text-slate-100'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>

                        <form onSubmit={handleSearchSubmit} className="flex items-center gap-1.5 flex-1 sm:flex-none">
                            <Input
                                placeholder="Filter by ID or name..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="h-8 text-xs w-full sm:w-44 bg-slate-950 border-slate-800"
                            />
                            <Button type="submit" size="sm" variant="ghost" className="h-8 px-2">
                                <Search className="h-3.5 w-3.5" />
                            </Button>
                        </form>
                    </div>
                </CardHeader>

                <CardContent className="p-0 overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-slate-950/70 border-slate-800">
                                <TableHead className="font-semibold text-slate-300">User</TableHead>
                                <TableHead className="font-semibold text-slate-300">User ID</TableHead>
                                <TableHead className="font-semibold text-slate-300">Base Role</TableHead>
                                <TableHead className="font-semibold text-slate-300">Active App Centers</TableHead>
                                <TableHead className="text-right font-semibold text-slate-300">One-Click Grant / Revoke</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody className="divide-y divide-slate-800/60">
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center py-10 text-slate-400">
                                        <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2 text-indigo-400" />
                                        Loading users...
                                    </TableCell>
                                </TableRow>
                            ) : users.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center py-10 text-slate-400">
                                        No users matched this filter.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                users.map((u) => (
                                    <TableRow key={u._id} className="hover:bg-slate-800/40 border-slate-800/50">
                                        <TableCell>
                                            <div className="flex items-center gap-2.5">
                                                <div className="h-9 w-9 rounded-full overflow-hidden bg-slate-800 flex items-center justify-center font-semibold text-slate-200 text-sm border border-slate-700 shrink-0">
                                                    {u.avatar || u.image ? (
                                                        <img src={u.avatar || u.image} alt="" className="h-full w-full object-cover" />
                                                    ) : (
                                                        u.name?.charAt(0) || 'U'
                                                    )}
                                                </div>
                                                <div>
                                                    <div className="font-semibold text-slate-100 text-sm">{u.name || 'Unnamed'}</div>
                                                    <div className="text-xs text-slate-400">{u.userName ? `@${u.userName}` : 'No username'}</div>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="font-mono text-xs font-semibold text-slate-200">
                                                ID: {u.userId || u.meethiId || u.uniqueId}
                                            </div>
                                            {u.isCoinSeller && (
                                                <div className="text-[10px] text-yellow-400 font-mono">
                                                    Stock: 🪙 {(u.sellerCoins || 0).toLocaleString()}
                                                </div>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className="capitalize text-xs border-slate-700 text-slate-300">
                                                {u.role || 'user'}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex flex-wrap gap-1">
                                                {u.isBd && (
                                                    <Badge className="bg-amber-500/15 text-amber-300 border-amber-500/30 text-[10px]">BD</Badge>
                                                )}
                                                {u.isAgency && (
                                                    <Badge className="bg-sky-500/15 text-sky-300 border-sky-500/30 text-[10px]">Agency</Badge>
                                                )}
                                                {u.isHost && (
                                                    <Badge className="bg-emerald-500/15 text-emerald-300 border-emerald-500/30 text-[10px]">Host</Badge>
                                                )}
                                                {u.isCoinSeller && (
                                                    <Badge className="bg-yellow-500/15 text-yellow-300 border-yellow-500/30 text-[10px]">Coin Seller</Badge>
                                                )}
                                                {u.canPrivateLive && (
                                                    <Badge className="bg-purple-500/15 text-purple-300 border-purple-500/30 text-[10px]">Private Live</Badge>
                                                )}
                                                {!u.isBd && !u.isAgency && !u.isHost && !u.isCoinSeller && !u.canPrivateLive && (
                                                    <span className="text-xs text-slate-500">None</span>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex flex-wrap items-center justify-end gap-1">
                                                {toggleCards.map((item) => {
                                                    const active = Boolean(u[item.field]);
                                                    const busy = togglingType === `${u.userId}-${item.type}`;
                                                    return (
                                                        <Button
                                                            key={item.type}
                                                            size="sm"
                                                            variant={active ? 'default' : 'outline'}
                                                            disabled={busy}
                                                            onClick={() => handleToggleAccess(u.userId, item.type, active)}
                                                            className={`h-7 text-[11px] px-2 ${
                                                                active
                                                                    ? 'bg-emerald-600/80 hover:bg-rose-600 text-white'
                                                                    : 'border-slate-700 text-slate-300 hover:bg-slate-800'
                                                            }`}
                                                        >
                                                            {busy ? '...' : active ? `✓ ${item.label.split(' ')[0]}` : `+ ${item.label.split(' ')[0]}`}
                                                        </Button>
                                                    );
                                                })}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}
