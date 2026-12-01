'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Badge } from '@/components/ui/Badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import {
  Megaphone,
  Gift,
  History,
  Users,
  Mic,
  Briefcase,
  Crown,
  Radio,
  ShieldCheck,
  Hash,
  Search,
  Send,
  Bell,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Trash2,
  Plus,
  Check,
  Smartphone,
  Inbox,
  Filter,
  Globe,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/apiClient';

export type AudienceTargetType =
  | 'all_everyone'
  | 'all_users'
  | 'all_hosts'
  | 'all_staff'
  | 'vip_users'
  | 'online_users'
  | 'specific_roles'
  | 'specific_users';

interface RoleOption {
  value: string;
  label: string;
  group: 'user' | 'host' | 'staff';
}

interface AudiencePreview {
  targetType: string;
  targetRoles: string[];
  targetLabel: string;
  totalCount: number;
  fcmReadyCount: number;
  onlineCount: number;
  roleBreakdown: Array<{ role: string; label: string; count: number }>;
  sampleUsers: Array<{
    _id: string;
    userId?: number;
    name?: string;
    role?: string;
    image?: string;
    isOnline?: boolean;
  }>;
}

interface AssetCatalogItem {
  _id: string;
  id?: string;
  uniqueId?: string;
  name: string;
  category: string;
  imageUrl?: string;
  animationUrl?: string;
  price?: number;
  previewColor?: string;
  audience?: string;
}

interface BulkAssetCartItem {
  asset: AssetCatalogItem;
  durationDays: number;
  autoEquip: boolean;
}

interface BroadcastHistoryItem {
  _id: string;
  kind: 'message' | 'asset';
  title: string;
  message: string;
  notificationType: string;
  targetType: string;
  targetRoles: string[];
  targetLabel: string;
  sendInApp: boolean;
  sendPush: boolean;
  assets: Array<{
    assetId: string;
    assetName: string;
    category: string;
    imageUrl?: string;
    durationDays: number;
    autoEquip: boolean;
  }>;
  stats: {
    totalTargeted: number;
    deliveredInApp: number;
    pushAttempted: number;
    pushSuccess: number;
    pushFailed: number;
    assetsGranted: number;
    failedCount: number;
  };
  status: 'processing' | 'completed' | 'failed';
  sentByName: string;
  sentByRole: string;
  createdAt: string;
}

interface BroadcastSummary {
  totalBroadcasts: number;
  messageBroadcasts: number;
  assetBroadcasts: number;
  totalNotificationsDelivered: number;
  totalPushSuccess: number;
  totalAssetsGranted: number;
}

interface BulkDispatchCenterProps {
  defaultMode?: 'message' | 'asset' | 'history';
  compactHeader?: boolean;
  onDispatchSuccess?: () => void;
}

const TARGET_PRESETS: Array<{
  id: AudienceTargetType;
  label: string;
  sublabel: string;
  icon: any;
  color: string;
}> = [
  { id: 'all_everyone', label: 'Everyone (All)', sublabel: 'Users + Hosts + Staff', icon: Globe, color: 'indigo' },
  { id: 'all_users', label: 'All Users', sublabel: 'Regular App Users', icon: Users, color: 'blue' },
  { id: 'all_hosts', label: 'All Hosts', sublabel: 'Voice & Live Hosts', icon: Mic, color: 'pink' },
  { id: 'all_staff', label: 'All Staff', sublabel: 'Admin, BD, Agency, CS...', icon: Briefcase, color: 'emerald' },
  { id: 'specific_roles', label: 'Specific Roles', sublabel: 'Pick 1 or more roles', icon: ShieldCheck, color: 'amber' },
  { id: 'vip_users', label: 'VIP / SVIP', sublabel: 'VIP, SVIP & King Users', icon: Crown, color: 'yellow' },
  { id: 'online_users', label: 'Online Now', sublabel: 'Currently Active Users', icon: Radio, color: 'cyan' },
  { id: 'specific_users', label: 'Specific IDs', sublabel: 'Custom User ID List', icon: Hash, color: 'violet' },
];

const ALL_ROLES: RoleOption[] = [
  { value: 'user', label: 'App Users', group: 'user' },
  { value: 'host', label: 'Hosts', group: 'host' },
  { value: 'agency', label: 'Agencies', group: 'staff' },
  { value: 'bd', label: 'BD', group: 'staff' },
  { value: 'bdLeader', label: 'BD Leaders', group: 'staff' },
  { value: 'coinSeller', label: 'Coin Sellers', group: 'staff' },
  { value: 'customerSupport', label: 'Customer Support', group: 'staff' },
  { value: 'admin', label: 'Admins', group: 'staff' },
  { value: 'superAdmin', label: 'Super Admins', group: 'staff' },
  { value: 'stateManager', label: 'State Managers', group: 'staff' },
  { value: 'countryManager', label: 'Country Managers', group: 'staff' },
  { value: 'operator', label: 'Operators', group: 'staff' },
  { value: 'owner', label: 'Owner', group: 'staff' },
];

const ASSET_CATEGORIES = [
  { label: 'All', value: 'All' },
  { label: 'Frames', value: 'Frames' },
  { label: 'Entry', value: 'Entry' },
  { label: 'Entrance', value: 'Entrance' },
  { label: 'Badge', value: 'Badge' },
  { label: 'Tag', value: 'Tag' },
  { label: 'Chat Bubble', value: 'Chat Bubble' },
  { label: 'Theme', value: 'Theme' },
  { label: 'Mic Wave', value: 'Mic Wave' },
  { label: 'Tassel', value: 'Tassel' },
  { label: 'VIP', value: 'VIP' },
  { label: 'King of Kings', value: 'King of Kings' },
];

const DURATION_OPTIONS = [
  { label: '1d', days: 1 },
  { label: '3d', days: 3 },
  { label: '7d', days: 7 },
  { label: '15d', days: 15 },
  { label: '30d', days: 30 },
  { label: '90d', days: 90 },
  { label: '365d', days: 365 },
  { label: 'Permanent', days: 0 },
];

const MESSAGE_TEMPLATES = [
  {
    label: 'Event Live',
    type: 'event' as const,
    title: '🎉 Special Yaro Event is Live!',
    message: 'Join the official event rooms now, complete tasks, and win exclusive frames, badges, and bonus rewards!',
  },
  {
    label: 'Host Update',
    type: 'system' as const,
    title: '🎤 Important Notice for Yaro Hosts',
    message: 'Dear Hosts, please complete your daily room hosting targets and check the Host Center for updated weekly bonus rewards.',
  },
  {
    label: 'Staff Briefing',
    type: 'system' as const,
    title: '👔 Yaro Management & Staff Update',
    message: 'Attention Staff Team: Please review pending host/agency approvals and ensure all reports are updated today.',
  },
  {
    label: 'Maintenance',
    type: 'system' as const,
    title: '🛠️ Scheduled App Upgrade Notice',
    message: 'We are upgrading Yaro for faster voice rooms and smoother gift animations. Thank you for your patience!',
  },
];

export function BulkDispatchCenter({
  defaultMode = 'message',
  compactHeader = false,
  onDispatchSuccess,
}: BulkDispatchCenterProps) {
  const [mode, setMode] = useState<'message' | 'asset' | 'history'>(defaultMode);

  // Audience State
  const [targetType, setTargetType] = useState<AudienceTargetType>('all_everyone');
  const [selectedRoles, setSelectedRoles] = useState<string[]>(['host']);
  const [rawUserIds, setRawUserIds] = useState('');
  const [excludeBanned, setExcludeBanned] = useState(true);
  const [excludeFake, setExcludeFake] = useState(true);
  const [onlineOnly, setOnlineOnly] = useState(false);

  // Audience Preview State
  const [preview, setPreview] = useState<AudiencePreview | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);

  // Message Form State
  const [msgTitle, setMsgTitle] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [notificationType, setNotificationType] = useState<'system' | 'promo' | 'event'>('system');
  const [sendInApp, setSendInApp] = useState(true);
  const [sendPush, setSendPush] = useState(true);

  // Asset Catalog & Cart State
  const [catalog, setCatalog] = useState<AssetCatalogItem[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [assetCategory, setAssetCategory] = useState('All');
  const [assetSearch, setAssetSearch] = useState('');
  const [assetCart, setAssetCart] = useState<BulkAssetCartItem[]>([]);
  const [assetNotifTitle, setAssetNotifTitle] = useState('');
  const [assetNotifMessage, setAssetNotifMessage] = useState('');

  // History State
  const [history, setHistory] = useState<BroadcastHistoryItem[]>([]);
  const [historySummary, setHistorySummary] = useState<BroadcastSummary>({
    totalBroadcasts: 0,
    messageBroadcasts: 0,
    assetBroadcasts: 0,
    totalNotificationsDelivered: 0,
    totalPushSuccess: 0,
    totalAssetsGranted: 0,
  });
  const [historyFilter, setHistoryFilter] = useState<'all' | 'message' | 'asset'>('all');
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Execution & Confirmation Modal
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const parsedUserIds = useMemo(() => {
    return rawUserIds
      .split(/[\s,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }, [rawUserIds]);

  const audiencePayload = useMemo(
    () => ({
      targetType,
      roles: targetType === 'specific_roles' ? selectedRoles : [],
      userIds: targetType === 'specific_users' ? parsedUserIds : [],
      filters: {
        excludeBanned,
        excludeFake,
        onlineOnly,
      },
    }),
    [targetType, selectedRoles, parsedUserIds, excludeBanned, excludeFake, onlineOnly]
  );

  // Fetch live audience preview (debounced)
  const fetchPreview = useCallback(async () => {
    try {
      setLoadingPreview(true);
      const res = await apiClient.post<AudiencePreview>('/api/admin/broadcast/preview', audiencePayload);
      if (res?.success && res?.data && typeof res.data === 'object') {
        setPreview({
          targetType: String(res.data.targetType || audiencePayload.targetType || 'all_everyone'),
          targetRoles: Array.isArray(res.data.targetRoles) ? res.data.targetRoles : [],
          targetLabel: String(res.data.targetLabel || 'Selected Audience'),
          totalCount: Number(res.data.totalCount || 0),
          fcmReadyCount: Number(res.data.fcmReadyCount || 0),
          onlineCount: Number(res.data.onlineCount || 0),
          roleBreakdown: Array.isArray(res.data.roleBreakdown) ? res.data.roleBreakdown : [],
          sampleUsers: Array.isArray(res.data.sampleUsers) ? res.data.sampleUsers : [],
        });
      }
    } catch (err: any) {
      console.warn('Audience preview notice:', err?.message);
    } finally {
      setLoadingPreview(false);
    }
  }, [audiencePayload]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchPreview();
    }, 280);
    return () => clearTimeout(timer);
  }, [fetchPreview]);

  // Fetch Asset Catalog
  const fetchCatalog = useCallback(async () => {
    try {
      setLoadingCatalog(true);
      const res = await apiClient.get<any>('/api/store/asset-catalog');
      if (res?.success && res?.data) {
        // Exclude Unique ID items from bulk grants (must be 1-to-1)
        const rawAssets = Array.isArray(res.data.assets) ? res.data.assets : [];
        const list = rawAssets.filter(
          (item: AssetCatalogItem) => item && String(item.category || '').trim() !== 'Unique ID'
        );
        setCatalog(list);
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load asset catalog');
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  // Fetch History
  const fetchHistory = useCallback(async () => {
    try {
      setLoadingHistory(true);
      const res = await apiClient.get<any>(`/api/admin/broadcast/history?kind=${historyFilter}&limit=50`);
      if (res?.success && res?.data) {
        setHistory(Array.isArray(res.data.items) ? res.data.items : []);
        if (res.data.summary && typeof res.data.summary === 'object') {
          setHistorySummary({
            totalBroadcasts: Number(res.data.summary.totalBroadcasts || 0),
            messageBroadcasts: Number(res.data.summary.messageBroadcasts || 0),
            assetBroadcasts: Number(res.data.summary.assetBroadcasts || 0),
            totalNotificationsDelivered: Number(res.data.summary.totalNotificationsDelivered || 0),
            totalPushSuccess: Number(res.data.summary.totalPushSuccess || 0),
            totalAssetsGranted: Number(res.data.summary.totalAssetsGranted || 0),
          });
        }
      }
    } catch (err: any) {
      console.warn('Broadcast history notice:', err?.message);
    } finally {
      setLoadingHistory(false);
    }
  }, [historyFilter]);

  useEffect(() => {
    fetchCatalog();
  }, [fetchCatalog]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const toggleRole = (roleValue: string) => {
    setSelectedRoles((prev) =>
      prev.includes(roleValue) ? prev.filter((r) => r !== roleValue) : [...prev, roleValue]
    );
  };

  const selectAllStaffRoles = () => {
    setSelectedRoles(ALL_ROLES.filter((r) => r.group === 'staff').map((r) => r.value));
  };

  // Asset Catalog filtering
  const filteredCatalog = useMemo(() => {
    const q = assetSearch.trim().toLowerCase();
    return catalog.filter((item) => {
      const catMatch =
        assetCategory === 'All' ||
        String(item.category || '').toLowerCase() === assetCategory.toLowerCase();
      const searchMatch =
        !q ||
        String(item.name || '').toLowerCase().includes(q) ||
        String(item.uniqueId || '').toLowerCase().includes(q) ||
        String(item.category || '').toLowerCase().includes(q);
      return catMatch && searchMatch;
    });
  }, [catalog, assetCategory, assetSearch]);

  const toggleAssetInCart = (asset: AssetCatalogItem) => {
    setAssetCart((prev) => {
      const exists = prev.some((c) => c.asset._id === asset._id);
      if (exists) {
        return prev.filter((c) => c.asset._id !== asset._id);
      }
      if (prev.length >= 10) {
        toast.warning('Maximum 10 assets can be sent in one bulk dispatch');
        return prev;
      }
      return [...prev, { asset, durationDays: 7, autoEquip: true }];
    });
  };

  const updateCartItem = (assetId: string, patch: Partial<BulkAssetCartItem>) => {
    setAssetCart((prev) =>
      prev.map((item) => (item.asset._id === assetId ? { ...item, ...patch } : item))
    );
  };

  const handleOpenConfirm = () => {
    if (!preview || preview.totalCount === 0) {
      toast.error('No recipients matched the selected audience. Please adjust target roles/filters.');
      return;
    }

    if (mode === 'message') {
      if (!msgTitle.trim() || !msgBody.trim()) {
        toast.error('Please enter both message title and message body');
        return;
      }
      if (!sendInApp && !sendPush) {
        toast.error('Enable at least one delivery channel (In-App Inbox or Push Notification)');
        return;
      }
    } else if (mode === 'asset') {
      if (assetCart.length === 0) {
        toast.error('Please select at least one asset to send');
        return;
      }
    }

    setConfirmOpen(true);
  };

  const handleExecuteDispatch = async () => {
    try {
      setSubmitting(true);

      if (mode === 'message') {
        const res = await apiClient.post<any>('/api/admin/broadcast/send-message', {
          title: msgTitle.trim(),
          message: msgBody.trim(),
          notificationType,
          sendInApp,
          sendPush,
          ...audiencePayload,
        });

        if (res.success) {
          const stats = res.data?.stats;
          toast.success(
            `Message sent to ${stats?.totalTargeted || 0} recipients! (In-App: ${stats?.deliveredInApp || 0}, Push: ${stats?.pushSuccess || 0}/${stats?.pushAttempted || 0})`
          );
          setMsgTitle('');
          setMsgBody('');
          setConfirmOpen(false);
          fetchHistory();
          onDispatchSuccess?.();
        }
      } else if (mode === 'asset') {
        const res = await apiClient.post<any>('/api/admin/broadcast/send-assets', {
          assets: assetCart.map((c) => ({
            assetId: c.asset._id,
            durationDays: c.durationDays,
            autoEquip: c.autoEquip,
          })),
          title: assetNotifTitle.trim() || undefined,
          message: assetNotifMessage.trim() || undefined,
          sendInApp,
          sendPush,
          ...audiencePayload,
        });

        if (res.success) {
          const stats = res.data?.stats;
          toast.success(
            `Granted ${assetCart.length} asset(s) to ${stats?.totalTargeted || 0} recipients! (${stats?.assetsGranted || 0} total grants)`
          );
          setAssetCart([]);
          setAssetNotifTitle('');
          setAssetNotifMessage('');
          setConfirmOpen(false);
          fetchHistory();
          onDispatchSuccess?.();
        }
      }
    } catch (err: any) {
      toast.error(err?.message || 'Bulk dispatch failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Header */}
      {!compactHeader && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-indigo-500/30">
                <Megaphone className="h-6 w-6 text-indigo-400" />
              </span>
              Yaro Bulk Broadcast & Asset Center
            </h2>
            <p className="text-slate-400 mt-1 text-xs md:text-sm">
              Ek baar me sabhi Users, sabhi Hosts, sabhi Staff, ya kisi bhi specific Role ko System Messages, Push Notifications aur Store Assets bhejein.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              fetchPreview();
              fetchCatalog();
              fetchHistory();
            }}
            className="border-slate-700 bg-slate-900/70 text-slate-200 hover:bg-slate-800 gap-2 w-fit"
          >
            <RefreshCw size={14} className={loadingPreview || loadingHistory ? 'animate-spin' : ''} />
            Refresh Live Counts
          </Button>
        </div>
      )}

      {/* Top Mode Switcher */}
      <div className="flex flex-wrap items-center gap-2 bg-slate-900/90 p-2 rounded-2xl border border-slate-800">
        <button
          type="button"
          onClick={() => setMode('message')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            mode === 'message'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/70'
          }`}
        >
          <Megaphone size={15} />
          Bulk Message & Push
        </button>

        <button
          type="button"
          onClick={() => setMode('asset')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            mode === 'asset'
              ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/20'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/70'
          }`}
        >
          <Gift size={15} />
          Bulk Send Assets {assetCart.length > 0 && `(${assetCart.length})`}
        </button>

        <button
          type="button"
          onClick={() => setMode('history')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            mode === 'history'
              ? 'bg-slate-700 text-white shadow-md'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/70'
          }`}
        >
          <History size={15} />
          Dispatch History ({historySummary.totalBroadcasts})
        </button>
      </div>

      {/* AUDIENCE TARGETING PANEL (Shown for Message & Asset modes) */}
      {mode !== 'history' && (
        <Card className="bg-slate-900/80 border-slate-800 shadow-xl">
          <CardHeader className="pb-3 border-b border-slate-800/80">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="h-6 w-6 rounded-full bg-indigo-500/20 border border-indigo-500/40 text-indigo-300 font-black text-xs flex items-center justify-center">
                  1
                </span>
                <div>
                  <CardTitle className="text-base font-bold text-slate-100">
                    Select Target Audience (Kisko Bhejna Hai?)
                  </CardTitle>
                  <CardDescription className="text-xs text-slate-400">
                    Choose Everyone, All Users, All Hosts, All Staff, or pick any combination of roles
                  </CardDescription>
                </div>
              </div>

              {/* Live Audience Counter Pill */}
              <div className="flex items-center gap-2 bg-slate-950/90 border border-indigo-500/30 rounded-xl px-3.5 py-2">
                {loadingPreview ? (
                  <RefreshCw size={14} className="animate-spin text-indigo-400" />
                ) : (
                  <CheckCircle2 size={14} className="text-emerald-400" />
                )}
                <div className="text-xs">
                  <span className="text-slate-400 mr-1.5">Matched:</span>
                  <span className="font-black text-white text-sm">
                    {(preview?.totalCount ?? 0).toLocaleString()}
                  </span>
                  <span className="text-slate-500 mx-1.5">•</span>
                  <span className="text-cyan-400 font-semibold">
                    {(preview?.fcmReadyCount ?? 0).toLocaleString()} Push Ready
                  </span>
                </div>
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-4 space-y-4">
            {/* Preset Cards Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {TARGET_PRESETS.map((preset) => {
                const IconComp = preset.icon;
                const active = targetType === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setTargetType(preset.id)}
                    className={`p-3 rounded-xl border text-left transition-all flex items-start gap-2.5 ${
                      active
                        ? 'bg-indigo-600/20 border-indigo-500 shadow-md shadow-indigo-500/10'
                        : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
                    }`}
                  >
                    <div
                      className={`p-2 rounded-lg shrink-0 ${
                        active ? 'bg-indigo-500 text-white' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      <IconComp size={15} />
                    </div>
                    <div className="min-w-0">
                      <p className={`text-xs font-bold truncate ${active ? 'text-white' : 'text-slate-200'}`}>
                        {preset.label}
                      </p>
                      <p className="text-[10px] text-slate-400 truncate mt-0.5">{preset.sublabel}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Specific Roles Multi-Select */}
            {targetType === 'specific_roles' && (
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-amber-500/30 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                    <ShieldCheck size={14} />
                    Select One or Multiple Roles ({selectedRoles.length} selected)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={selectAllStaffRoles}
                      className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25"
                    >
                      Select All Staff
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedRoles(ALL_ROLES.map((r) => r.value))}
                      className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 hover:bg-indigo-500/25"
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedRoles([])}
                      className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-slate-800 text-slate-400 hover:text-slate-200"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {ALL_ROLES.map((role) => {
                    const isSelected = selectedRoles.includes(role.value);
                    return (
                      <button
                        key={role.value}
                        type="button"
                        onClick={() => toggleRole(role.value)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all flex items-center gap-1.5 ${
                          isSelected
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                        }`}
                      >
                        {isSelected && <Check size={12} className="text-amber-300" />}
                        {role.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Specific User IDs Input */}
            {targetType === 'specific_users' && (
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-violet-500/30 space-y-2">
                <label className="text-xs font-bold text-violet-300 flex items-center gap-1.5">
                  <Hash size={14} />
                  Enter User IDs (comma, space, or new line separated)
                </label>
                <Textarea
                  placeholder="Example: 100000001, 100000002, 100000055"
                  value={rawUserIds}
                  onChange={(e) => setRawUserIds(e.target.value)}
                  rows={2}
                  className="bg-slate-900 border-slate-800 text-xs font-mono"
                />
                <p className="text-[10px] text-slate-400">
                  Detected {parsedUserIds.length} User ID(s). Supports numeric User IDs, Meethi IDs, and custom display IDs.
                </p>
              </div>
            )}

            {/* Smart Filters + Breakdown Row */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <span className="text-slate-400 font-semibold flex items-center gap-1">
                  <Filter size={13} /> Filters:
                </span>
                <label className="flex items-center gap-1.5 cursor-pointer text-slate-300">
                  <input
                    type="checkbox"
                    checked={excludeBanned}
                    onChange={(e) => setExcludeBanned(e.target.checked)}
                    className="rounded accent-indigo-500"
                  />
                  Exclude Banned
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer text-slate-300">
                  <input
                    type="checkbox"
                    checked={excludeFake}
                    onChange={(e) => setExcludeFake(e.target.checked)}
                    className="rounded accent-indigo-500"
                  />
                  Exclude Test/Fake IDs
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer text-slate-300">
                  <input
                    type="checkbox"
                    checked={onlineOnly}
                    onChange={(e) => setOnlineOnly(e.target.checked)}
                    className="rounded accent-cyan-500"
                  />
                  Online Only
                </label>
              </div>

              {/* Role Breakdown Pills */}
              {Array.isArray(preview?.roleBreakdown) && preview.roleBreakdown.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {preview.roleBreakdown.slice(0, 6).map((item) => (
                    <Badge
                      key={item.role}
                      className="bg-slate-800/90 text-slate-300 border border-slate-700 text-[10px] font-mono"
                    >
                      {item.label}: {item.count}
                    </Badge>
                  ))}
                  {preview.roleBreakdown.length > 6 && (
                    <Badge className="bg-slate-800 text-slate-400 text-[10px]">
                      +{preview.roleBreakdown.length - 6} more
                    </Badge>
                  )}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* MODE 1: BULK SYSTEM MESSAGE & PUSH NOTIFICATION */}
      {mode === 'message' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-8 bg-slate-900/80 border-slate-800 shadow-xl">
            <CardHeader className="pb-3 border-b border-slate-800/80">
              <div className="flex items-center gap-2">
                <span className="h-6 w-6 rounded-full bg-indigo-500/20 border border-indigo-500/40 text-indigo-300 font-black text-xs flex items-center justify-center">
                  2
                </span>
                <div>
                  <CardTitle className="text-base font-bold text-slate-100">
                    Compose Broadcast Message & Push Notification
                  </CardTitle>
                  <CardDescription className="text-xs text-slate-400">
                    Delivered to App System Inbox, Live Socket, and Mobile Push Notification
                  </CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent className="pt-4 space-y-4 text-xs">
              {/* Quick Templates */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-slate-400">Quick Templates:</span>
                <div className="flex flex-wrap gap-2">
                  {MESSAGE_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.label}
                      type="button"
                      onClick={() => {
                        setMsgTitle(tpl.title);
                        setMsgBody(tpl.message);
                        setNotificationType(tpl.type);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700 text-[11px] font-medium transition-colors"
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="font-semibold text-slate-300">Notification Title *</label>
                  <Input
                    placeholder="e.g. 🎉 Special Weekend Bonus Live Now!"
                    value={msgTitle}
                    onChange={(e) => setMsgTitle(e.target.value)}
                    className="bg-slate-950 border-slate-800 text-slate-100"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-300">Category</label>
                  <select
                    value={notificationType}
                    onChange={(e) => setNotificationType(e.target.value as any)}
                    className="flex h-10 w-full rounded-md border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="system">System Announcement</option>
                    <option value="event">Event Notification</option>
                    <option value="promo">Promo / Offer</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-300">Message Content *</label>
                <Textarea
                  placeholder="Write your announcement message here..."
                  value={msgBody}
                  onChange={(e) => setMsgBody(e.target.value)}
                  rows={5}
                  className="bg-slate-950 border-slate-800 text-slate-100 text-xs"
                />
              </div>

              {/* Delivery Channels */}
              <div className="flex flex-wrap items-center gap-4 p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                <span className="font-bold text-slate-300">Delivery Channels:</span>
                <label className="flex items-center gap-2 cursor-pointer text-slate-200">
                  <input
                    type="checkbox"
                    checked={sendInApp}
                    onChange={(e) => setSendInApp(e.target.checked)}
                    className="accent-indigo-500"
                  />
                  <Inbox size={14} className="text-indigo-400" />
                  App Inbox (System Messages)
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-slate-200">
                  <input
                    type="checkbox"
                    checked={sendPush}
                    onChange={(e) => setSendPush(e.target.checked)}
                    className="accent-cyan-500"
                  />
                  <Smartphone size={14} className="text-cyan-400" />
                  Mobile Push Notification (FCM)
                </label>
              </div>

              <Button
                type="button"
                onClick={handleOpenConfirm}
                disabled={submitting || !preview || preview.totalCount === 0}
                className="w-full py-3 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-bold text-sm gap-2 shadow-lg shadow-indigo-600/20"
              >
                <Send size={16} />
                Send Message to {(preview?.totalCount ?? 0).toLocaleString()} Recipients
              </Button>
            </CardContent>
          </Card>

          {/* Right: Live Mobile Push Preview + Sample Matched Users */}
          <div className="lg:col-span-4 space-y-4">
            <Card className="bg-slate-900/80 border-slate-800">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-bold text-slate-200 flex items-center gap-2">
                  <Bell size={15} className="text-indigo-400" />
                  Live Phone Notification Preview
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 shadow-inner space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] text-slate-500">
                    <span className="font-bold text-indigo-400 flex items-center gap-1">
                      <Sparkles size={11} /> Yaro Official
                    </span>
                    <span>Just now</span>
                  </div>
                  <p className="text-xs font-bold text-white break-words">
                    {msgTitle.trim() || 'Notification Title Preview'}
                  </p>
                  <p className="text-[11px] text-slate-300 leading-relaxed break-words">
                    {msgBody.trim() || 'Your broadcast message body will appear here in App Inbox & Push Notification.'}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-slate-900/80 border-slate-800">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-bold text-slate-200">
                  Audience Snapshot
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                    <p className="text-[10px] text-slate-400">Targeted</p>
                    <p className="text-base font-black text-white">
                      {(preview?.totalCount ?? 0).toLocaleString()}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                    <p className="text-[10px] text-slate-400">Push Ready</p>
                    <p className="text-base font-black text-cyan-400">
                      {(preview?.fcmReadyCount ?? 0).toLocaleString()}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                    <p className="text-[10px] text-slate-400">Online</p>
                    <p className="text-base font-black text-emerald-400">
                      {(preview?.onlineCount ?? 0).toLocaleString()}
                    </p>
                  </div>
                </div>

                {Array.isArray(preview?.sampleUsers) && preview.sampleUsers.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-semibold text-slate-400 uppercase">
                      Sample Recipients
                    </p>
                    {preview.sampleUsers.map((u) => (
                      <div
                        key={u._id}
                        className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-950/70 border border-slate-800/70"
                      >
                        <span className="text-slate-200 font-medium truncate max-w-[140px]">
                          {u.name || 'User'} <span className="text-slate-500 font-mono text-[10px]">#{u.userId}</span>
                        </span>
                        <Badge className="text-[9px] bg-slate-800 text-slate-300 capitalize">
                          {u.role}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* MODE 2: BULK SEND ASSETS (Frames, Entry Effects, Badges, Bubbles, Themes, VIP) */}
      {mode === 'asset' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left 7 cols: Asset Picker */}
          <Card className="lg:col-span-7 bg-slate-900/80 border-slate-800 shadow-xl">
            <CardHeader className="pb-3 border-b border-slate-800/80">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="h-6 w-6 rounded-full bg-purple-500/20 border border-purple-500/40 text-purple-300 font-black text-xs flex items-center justify-center">
                    2
                  </span>
                  <div>
                    <CardTitle className="text-base font-bold text-slate-100">
                      Select Assets to Grant in Bulk
                    </CardTitle>
                    <CardDescription className="text-xs text-slate-400">
                      Pick up to 10 Store Assets (Frames, Entries, Badges, Bubbles, Themes, VIP). Unique IDs are excluded.
                    </CardDescription>
                  </div>
                </div>
              </div>
            </CardHeader>

            <CardContent className="pt-4 space-y-3">
              {/* Search & Category Tabs */}
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Search frames, entries, badges, themes..."
                  value={assetSearch}
                  onChange={(e) => setAssetSearch(e.target.value)}
                  className="pl-9 bg-slate-950 border-slate-800 text-xs"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {ASSET_CATEGORIES.map((cat) => (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => setAssetCategory(cat.value)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                      assetCategory === cat.value
                        ? 'bg-purple-600 text-white'
                        : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-slate-200'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Asset Grid */}
              {loadingCatalog ? (
                <div className="py-12 text-center text-slate-400 text-xs flex flex-col items-center gap-2">
                  <RefreshCw size={20} className="animate-spin text-purple-400" />
                  Loading Store Asset Catalog...
                </div>
              ) : filteredCatalog.length === 0 ? (
                <div className="py-10 text-center text-slate-500 text-xs">
                  No assets matched your filter.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[430px] overflow-y-auto pr-1">
                  {filteredCatalog.map((item) => {
                    const isSelected = assetCart.some((c) => c.asset._id === item._id);
                    return (
                      <button
                        key={item._id}
                        type="button"
                        onClick={() => toggleAssetInCart(item)}
                        className={`p-2.5 rounded-xl border text-left transition-all flex flex-col gap-2 relative ${
                          isSelected
                            ? 'bg-purple-600/20 border-purple-500 shadow-md shadow-purple-500/15'
                            : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <Badge className="text-[9px] bg-slate-800 text-slate-300 border-slate-700 truncate max-w-[100px]">
                            {item.category}
                          </Badge>
                          <span
                            className={`h-5 w-5 rounded-full flex items-center justify-center ${
                              isSelected ? 'bg-purple-500 text-white' : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {isSelected ? <Check size={12} /> : <Plus size={12} />}
                          </span>
                        </div>

                        <div className="h-14 w-full rounded-lg bg-slate-900/90 flex items-center justify-center overflow-hidden border border-slate-800/80">
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              className="h-12 w-12 object-contain"
                            />
                          ) : (
                            <Sparkles size={20} className="text-purple-400" />
                          )}
                        </div>

                        <p className="text-xs font-bold text-slate-100 truncate">{item.name}</p>
                      </button>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Right 5 cols: Selected Bulk Asset Cart & Dispatch Controls */}
          <Card className="lg:col-span-5 bg-slate-900/80 border-slate-800 shadow-xl h-fit">
            <CardHeader className="pb-3 border-b border-slate-800/80">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-bold text-slate-100 flex items-center gap-2">
                  <Gift size={16} className="text-purple-400" />
                  Selected Assets ({assetCart.length})
                </CardTitle>
                {assetCart.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setAssetCart([])}
                    className="text-[11px] text-rose-400 hover:text-rose-300 font-semibold"
                  >
                    Clear Cart
                  </button>
                )}
              </div>
              <CardDescription className="text-xs text-slate-400">
                Configure validity duration & auto-equip for each asset
              </CardDescription>
            </CardHeader>

            <CardContent className="pt-4 space-y-4 text-xs">
              {assetCart.length === 0 ? (
                <div className="py-8 px-4 text-center rounded-xl border border-dashed border-slate-800 bg-slate-950/50 text-slate-400">
                  <Gift size={24} className="mx-auto mb-2 text-slate-600" />
                  <p className="font-semibold text-slate-300">No assets selected yet</p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Click any Frame, Entry Effect, Badge, Bubble, Theme, or VIP item on the left.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
                  {assetCart.map((entry) => (
                    <div
                      key={entry.asset._id}
                      className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          {entry.asset.imageUrl ? (
                            <img
                              src={entry.asset.imageUrl}
                              alt={entry.asset.name}
                              className="h-8 w-8 rounded-lg object-contain bg-slate-900 p-0.5 shrink-0"
                            />
                          ) : (
                            <Sparkles size={16} className="text-purple-400 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className="font-bold text-slate-100 truncate">{entry.asset.name}</p>
                            <p className="text-[10px] text-slate-400">{entry.asset.category}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleAssetInCart(entry.asset)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800/70">
                        <div className="flex flex-wrap gap-1">
                          {DURATION_OPTIONS.map((opt) => (
                            <button
                              key={opt.days}
                              type="button"
                              onClick={() => updateCartItem(entry.asset._id, { durationDays: opt.days })}
                              className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${
                                entry.durationDays === opt.days
                                  ? 'bg-purple-600 text-white'
                                  : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>

                        <label className={`flex items-center gap-1.5 cursor-pointer text-[11px] font-semibold ${entry.autoEquip ? 'text-emerald-400' : 'text-slate-400'}`}>
                          <input
                            type="checkbox"
                            checked={entry.autoEquip}
                            onChange={(e) =>
                              updateCartItem(entry.asset._id, { autoEquip: e.target.checked })
                            }
                            className="accent-emerald-500"
                          />
                          Auto-Active (Equip Immediately)
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Optional Custom Inbox Notification */}
              <div className="space-y-2.5 pt-2 border-t border-slate-800/80">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-300">
                    Notification Title (Optional)
                  </label>
                  <Input
                    placeholder="Auto-generated if left blank"
                    value={assetNotifTitle}
                    onChange={(e) => setAssetNotifTitle(e.target.value)}
                    className="bg-slate-950 border-slate-800 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-300">
                    Reward Message (Optional)
                  </label>
                  <Textarea
                    placeholder="e.g. Congratulations! Enjoy this gift from Yaro Admin Team."
                    value={assetNotifMessage}
                    onChange={(e) => setAssetNotifMessage(e.target.value)}
                    rows={2}
                    className="bg-slate-950 border-slate-800 text-xs"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-4 text-[11px]">
                  <label className="flex items-center gap-1.5 cursor-pointer text-slate-300">
                    <input
                      type="checkbox"
                      checked={sendInApp}
                      onChange={(e) => setSendInApp(e.target.checked)}
                      className="accent-purple-500"
                    />
                    Send Inbox Notice
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer text-slate-300">
                    <input
                      type="checkbox"
                      checked={sendPush}
                      onChange={(e) => setSendPush(e.target.checked)}
                      className="accent-cyan-500"
                    />
                    Send Push Alert
                  </label>
                </div>
              </div>

              <Button
                type="button"
                onClick={handleOpenConfirm}
                disabled={submitting || assetCart.length === 0 || !preview || preview.totalCount === 0}
                className="w-full py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold text-sm gap-2 shadow-lg shadow-purple-600/20"
              >
                <Sparkles size={16} />
                Grant {assetCart.length} Asset(s) to {(preview?.totalCount ?? 0).toLocaleString()} Recipients
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* MODE 3: REAL PERSISTENT HISTORY & DELIVERY LOGS */}
      {mode === 'history' && (
        <div className="space-y-4">
          {/* Summary Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Card className="bg-slate-900/80 border-slate-800 p-4">
              <p className="text-[11px] text-slate-400 font-semibold">Total Dispatches</p>
              <p className="text-2xl font-black text-white mt-1">
                {historySummary.totalBroadcasts.toLocaleString()}
              </p>
              <p className="text-[10px] text-slate-500 mt-0.5">
                {historySummary.messageBroadcasts} Messages • {historySummary.assetBroadcasts} Asset Drops
              </p>
            </Card>
            <Card className="bg-slate-900/80 border-slate-800 p-4">
              <p className="text-[11px] text-slate-400 font-semibold">In-App Delivered</p>
              <p className="text-2xl font-black text-indigo-400 mt-1">
                {historySummary.totalNotificationsDelivered.toLocaleString()}
              </p>
              <p className="text-[10px] text-slate-500 mt-0.5">System Inbox Messages</p>
            </Card>
            <Card className="bg-slate-900/80 border-slate-800 p-4">
              <p className="text-[11px] text-slate-400 font-semibold">Push Delivered (FCM)</p>
              <p className="text-2xl font-black text-cyan-400 mt-1">
                {historySummary.totalPushSuccess.toLocaleString()}
              </p>
              <p className="text-[10px] text-slate-500 mt-0.5">Mobile Push Alerts</p>
            </Card>
            <Card className="bg-slate-900/80 border-slate-800 p-4">
              <p className="text-[11px] text-slate-400 font-semibold">Bulk Assets Granted</p>
              <p className="text-2xl font-black text-purple-400 mt-1">
                {historySummary.totalAssetsGranted.toLocaleString()}
              </p>
              <p className="text-[10px] text-slate-500 mt-0.5">Total Items Credited</p>
            </Card>
          </div>

          {/* Filter Bar */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {(['all', 'message', 'asset'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setHistoryFilter(k)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all ${
                    historyFilter === k
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
                  }`}
                >
                  {k === 'all' ? 'All Dispatches' : k === 'message' ? 'Messages Only' : 'Assets Only'}
                </button>
              ))}
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={fetchHistory}
              className="border-slate-700 bg-slate-900 text-slate-300 text-xs gap-1.5"
            >
              <RefreshCw size={13} className={loadingHistory ? 'animate-spin' : ''} />
              Refresh
            </Button>
          </div>

          {/* History List */}
          {loadingHistory ? (
            <div className="py-12 text-center text-slate-400 text-xs">Loading broadcast history...</div>
          ) : history.length === 0 ? (
            <Card className="bg-slate-900/70 border-slate-800 p-10 text-center text-slate-400 text-sm">
              No bulk broadcasts or mass asset drops recorded yet.
            </Card>
          ) : (
            <div className="space-y-3">
              {history.map((item) => (
                <Card
                  key={item._id}
                  className="bg-slate-900/80 border-slate-800 p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge
                        className={
                          item.kind === 'asset'
                            ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40 text-[10px]'
                            : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 text-[10px]'
                        }
                      >
                        {item.kind === 'asset' ? '🎁 BULK ASSET' : '📢 BULK MESSAGE'}
                      </Badge>
                      <Badge className="bg-slate-800 text-slate-300 text-[10px]">
                        {item.targetLabel}
                      </Badge>
                      <Badge
                        className={
                          item.status === 'completed'
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px]'
                            : item.status === 'failed'
                              ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30 text-[10px]'
                              : 'bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px]'
                        }
                      >
                        {String(item?.status || 'completed').toUpperCase()}
                      </Badge>
                    </div>
                    <span className="text-[11px] text-slate-500 font-mono">
                      {new Date(item.createdAt).toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div>
                    <h4 className="font-bold text-sm text-white">{item.title}</h4>
                    <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">{item.message}</p>
                  </div>

                  {item.assets && item.assets.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {item.assets.map((a, idx) => (
                        <Badge
                          key={`${item._id}-asset-${idx}`}
                          className="bg-purple-950/60 text-purple-200 border border-purple-500/30 text-[10px]"
                        >
                          🎁 {a.assetName} ({a.durationDays > 0 ? `${a.durationDays}d` : 'Permanent'})
                        </Badge>
                      ))}
                    </div>
                  )}

                  <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span>
                      Sent by <strong className="text-slate-200">{item.sentByName}</strong> ({item.sentByRole})
                    </span>
                    <div className="flex flex-wrap items-center gap-3 font-mono text-[10px]">
                      <span className="text-slate-300">Targeted: {item.stats?.totalTargeted || 0}</span>
                      <span className="text-indigo-400">In-App: {item.stats?.deliveredInApp || 0}</span>
                      <span className="text-cyan-400">
                        Push: {item.stats?.pushSuccess || 0}/{item.stats?.pushAttempted || 0}
                      </span>
                      {item.kind === 'asset' && (
                        <span className="text-purple-400">
                          Granted: {item.stats?.assetsGranted || 0}
                        </span>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SAFETY CONFIRMATION DIALOG */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-100">
              <AlertTriangle className="h-5 w-5 text-amber-400" />
              <span>
                {mode === 'asset' ? 'Confirm Bulk Asset Grant' : 'Confirm Bulk Message Broadcast'}
              </span>
            </DialogTitle>
            <DialogDescription>
              Please double-check recipient count and payload before dispatching. This action will immediately notify/credit all matched accounts.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
              <p className="text-slate-400">Target Audience:</p>
              <p className="font-bold text-white text-sm">{preview?.targetLabel}</p>
              <p className="text-emerald-400 font-bold">
                {(preview?.totalCount ?? 0).toLocaleString()} Recipients •{' '}
                {(preview?.fcmReadyCount ?? 0).toLocaleString()} Push-Ready Devices
              </p>
            </div>

            {mode === 'message' ? (
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                <p className="text-slate-400">Message Preview:</p>
                <p className="font-bold text-indigo-300">{msgTitle}</p>
                <p className="text-slate-300">{msgBody}</p>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                <p className="text-slate-400">
                  Assets to Grant ({assetCart.length} × {(preview?.totalCount ?? 0).toLocaleString()} ={' '}
                  {(assetCart.length * (preview?.totalCount ?? 0)).toLocaleString()} total grants):
                </p>
                {assetCart.map((c) => (
                  <div key={c.asset._id} className="flex items-center justify-between text-xs">
                    <span className="text-purple-300 font-semibold">{c.asset.name}</span>
                    <span className="text-amber-300 font-mono">
                      {c.durationDays > 0 ? `${c.durationDays}d` : 'Permanent'} •{' '}
                      {c.autoEquip ? 'Auto-Equip' : 'Inventory'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setConfirmOpen(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button
              onClick={handleExecuteDispatch}
              disabled={submitting}
              className={
                mode === 'asset'
                  ? 'bg-purple-600 hover:bg-purple-700 font-bold gap-2'
                  : 'bg-indigo-600 hover:bg-indigo-700 font-bold gap-2'
              }
            >
              {submitting ? <RefreshCw size={14} className="animate-spin" /> : <Send size={14} />}
              {submitting
                ? 'Dispatching...'
                : mode === 'asset'
                  ? `Confirm & Grant to ${(preview?.totalCount ?? 0).toLocaleString()} Users`
                  : `Confirm & Send to ${(preview?.totalCount ?? 0).toLocaleString()} Users`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
