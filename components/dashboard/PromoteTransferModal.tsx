'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRightLeft, ArrowUpDown, Loader2, Search, ShieldCheck, X } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/apiClient';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/contexts/AuthContext';

export interface PromoteTransferTarget {
  kind: 'member' | 'request';
  id: string;
  name: string;
  currentRole: string;
  userId?: string | number;
  currentParentLabel?: string;
}

interface HigherParentOption {
  _id: string;
  userId: number | string;
  name: string;
  email?: string;
  phoneNumber?: string;
  role: string;
  roleLabel: string;
  roleRank: number;
  referralCode?: string;
  country?: string;
  state?: string;
}

const ROLE_OPTIONS = [
  { value: 'operator', label: 'Operator', rank: 90 },
  { value: 'countryManager', label: 'Country Manager', rank: 86 },
  { value: 'stateManager', label: 'State Manager', rank: 83 },
  { value: 'superAdmin', label: 'Super Admin', rank: 80 },
  { value: 'admin', label: 'Admin', rank: 70 },
  { value: 'bdLeader', label: 'BD Leader', rank: 40 },
  { value: 'bd', label: 'BD', rank: 30 },
  { value: 'teamLeader', label: 'Team Leader', rank: 25 },
  { value: 'agency', label: 'Agency', rank: 20 },
  { value: 'coinSeller', label: 'Coin Seller', rank: 18 },
  { value: 'customerSupport', label: 'Customer Support', rank: 16 },
  { value: 'host', label: 'Host', rank: 10 },
  { value: 'user', label: 'Regular User (App)', rank: 1 },
];

const normalizeRoleKey = (raw: string): string => {
  const s = String(raw || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (s === 'superadmin') return 'superAdmin';
  if (s === 'countrymanager') return 'countryManager';
  if (s === 'statemanager') return 'stateManager';
  if (s === 'bdleader') return 'bdLeader';
  if (s === 'teamleader') return 'teamLeader';
  if (s === 'coinseller' || s === 'seller') return 'coinSeller';
  if (s === 'customersupport' || s === 'customerservice' || s === 'support') return 'customerSupport';
  if (['owner', 'operator', 'admin', 'bd', 'agency', 'host', 'user'].includes(s)) return s;
  return 'user';
};

export function PromoteTransferModal({
  isOpen,
  initialMode = 'role',
  target,
  onClose,
  onCompleted,
}: {
  isOpen: boolean;
  initialMode?: 'role' | 'transfer';
  target: PromoteTransferTarget | null;
  onClose: () => void;
  onCompleted: () => void;
}) {
  const { user: currentUser } = useAuth();
  const canonicalActor = normalizeRoleKey(currentUser?.role || 'user');
  const canPromoteOrTransfer = canonicalActor === 'owner' || canonicalActor === 'operator';
  const [mode, setMode] = useState<'role' | 'transfer'>(initialMode);
  const [selectedRole, setSelectedRole] = useState('host');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [parentSearch, setParentSearch] = useState('');
  const [loadingTargets, setLoadingTargets] = useState(false);
  const [parentOptions, setParentOptions] = useState<HigherParentOption[]>([]);
  const [selectedParentId, setSelectedParentId] = useState('');

  const currentRoleCanonical = useMemo(
    () => normalizeRoleKey(target?.currentRole || 'user'),
    [target?.currentRole]
  );

  const currentRank = useMemo(() => {
    const found = ROLE_OPTIONS.find((r) => r.value === currentRoleCanonical);
    return found ? found.rank : 1;
  }, [currentRoleCanonical]);

  useEffect(() => {
    if (!isOpen || !target) return;
    setMode(initialMode);
    setSelectedRole(currentRoleCanonical);
    setReason('');
    setParentSearch('');
    setSelectedParentId('');
  }, [isOpen, target, initialMode, currentRoleCanonical]);

  useEffect(() => {
    if (!isOpen || !target || mode !== 'transfer') return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        setLoadingTargets(true);
        const params: Record<string, string> = {
          targetRole: currentRoleCanonical,
          ...(parentSearch.trim() ? { search: parentSearch.trim() } : {}),
        };
        if (target.kind === 'member' && target.id) params.memberId = target.id;
        if (target.kind === 'request' && target.id) params.requestId = target.id;
        const res = await apiClient.get<{ targets: HigherParentOption[] }>('/api/admin/roles/transfer-targets', params);
        if (!active) return;
        const list = Array.isArray(res?.data?.targets) ? res.data.targets : [];
        setParentOptions(list);
      } catch (err: any) {
        if (active) toast.error(err?.message || 'Failed to load higher-role targets');
      } finally {
        if (active) setLoadingTargets(false);
      }
    }, 220);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [isOpen, target, mode, currentRoleCanonical, parentSearch]);

  if (!isOpen || !target || !canPromoteOrTransfer) return null;

  const targetOptionRank = ROLE_OPTIONS.find((r) => r.value === selectedRole)?.rank ?? 1;
  const directionBadge =
    targetOptionRank > currentRank
      ? 'Promote ▲'
      : targetOptionRank < currentRank
        ? 'Downgrade ▼'
        : 'Current Role';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      if (mode === 'role') {
        const endpoint =
          target.kind === 'request'
            ? `/api/ems/requests/${target.id}/change-role`
            : `/api/admin/roles/member/${target.id}/change-role`;
        const res = await apiClient.post(endpoint, {
          targetRole: selectedRole,
          reason: reason.trim(),
        });
        toast.success(res?.message || 'Role updated successfully');
      } else {
        if (!selectedParentId) {
          toast.error('Select a higher-role account to transfer under');
          return;
        }
        const endpoint =
          target.kind === 'request'
            ? `/api/ems/requests/${target.id}/transfer`
            : `/api/admin/roles/member/${target.id}/transfer-parent`;
        const res = await apiClient.post(endpoint, {
          newParentId: selectedParentId,
          reason: reason.trim(),
          note: reason.trim(),
        });
        toast.success(res?.message || 'Transferred successfully');
      }
      onCompleted();
      onClose();
    } catch (err: any) {
      toast.error(err?.message || 'Operation failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-700 p-6 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-indigo-400" />
              Promote / Downgrade &amp; Transfer
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {target.name} {target.userId ? `• ID: ${target.userId}` : ''} • Current:{' '}
              <span className="text-cyan-300 font-semibold">
                {ROLE_OPTIONS.find((r) => r.value === currentRoleCanonical)?.label || target.currentRole}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switch */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-950 border border-slate-800">
          <button
            type="button"
            onClick={() => setMode('role')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition ${
              mode === 'role'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            Promote / Downgrade
          </button>
          <button
            type="button"
            onClick={() => setMode('transfer')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition ${
              mode === 'transfer'
                ? 'bg-emerald-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            Transfer Under Higher Role
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'role' ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-300">Select New Role</label>
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                    targetOptionRank > currentRank
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : targetOptionRank < currentRank
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {directionBadge}
                </span>
              </div>
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="w-full h-10 rounded-xl bg-slate-950 border border-slate-700 px-3 text-sm text-white"
              >
                {ROLE_OPTIONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label} (Level {r.rank})
                    {r.value === currentRoleCanonical
                      ? ' — Current'
                      : r.rank > currentRank
                        ? ' — Promote ▲'
                        : ' — Downgrade ▼'}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="space-y-2.5">
              <label className="text-xs font-semibold text-slate-300 block">
                Select New Higher-Role Manager / Parent
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  placeholder="Search higher-role account by Name, User ID, Referral Code..."
                  value={parentSearch}
                  onChange={(e) => setParentSearch(e.target.value)}
                  className="pl-9 bg-slate-950 border-slate-700"
                />
              </div>

              <div className="max-h-52 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950 divide-y divide-slate-800/80">
                {loadingTargets ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    <Loader2 className="w-4 h-4 animate-spin mx-auto mb-1" />
                    Loading higher-role parents...
                  </div>
                ) : parentOptions.length === 0 ? (
                  <div className="p-5 text-center text-xs text-slate-500">
                    No active account found with a role strictly higher than{' '}
                    {ROLE_OPTIONS.find((r) => r.value === currentRoleCanonical)?.label || target.currentRole}.
                  </div>
                ) : (
                  parentOptions.map((opt) => {
                    const active = selectedParentId === opt._id;
                    return (
                      <button
                        key={opt._id}
                        type="button"
                        onClick={() => setSelectedParentId(opt._id)}
                        className={`w-full text-left px-3 py-2.5 flex items-center justify-between gap-2 transition ${
                          active ? 'bg-emerald-500/15 border-l-2 border-emerald-400' : 'hover:bg-slate-900'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">{opt.name}</p>
                          <p className="text-[11px] text-slate-400 font-mono truncate">
                            ID: {opt.userId}
                            {opt.referralCode ? ` • ${opt.referralCode}` : ''}
                            {opt.country || opt.state ? ` • ${[opt.state, opt.country].filter(Boolean).join(', ')}` : ''}
                          </p>
                        </div>
                        <span className="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                          {opt.roleLabel}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Reason / Remarks (Optional)
            </label>
            <Input
              placeholder="e.g. Promoted for performance / Transferred under Regional Manager"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="bg-slate-950 border-slate-700"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : null}
              {mode === 'role' ? 'Update Role' : 'Confirm Transfer'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
