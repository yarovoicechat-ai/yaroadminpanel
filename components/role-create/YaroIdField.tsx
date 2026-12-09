'use client';

import React, { useState } from 'react';
import { CheckCircle2, AlertCircle, Search, Loader2, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/apiClient';

export interface YaroIdVerifyState {
    yaroId: string;
    isVerified: boolean;
    userId?: number;
    name?: string;
    userName?: string;
    image?: string;
    role?: string;
}

interface YaroIdFieldProps {
    value: string;
    onChange: (value: string, verifiedState?: YaroIdVerifyState) => void;
    variant?: 'dark' | 'dashboard';
    accentFocusClass?: string;
    label?: string;
    required?: boolean;
    helperText?: string;
}

export function YaroIdField({
    value,
    onChange,
    variant = 'dark',
    accentFocusClass = 'focus:ring-amber-400',
    label = 'Yaro User ID',
    required = true,
    helperText = 'Enter your registered Yaro App User ID and click Check to verify before moving forward.',
}: YaroIdFieldProps) {
    const [checking, setChecking] = useState(false);
    const [verifiedInfo, setVerifiedInfo] = useState<YaroIdVerifyState | null>(null);
    const [errorMsg, setErrorMsg] = useState('');

    const isVerified = Boolean(
        verifiedInfo &&
        verifiedInfo.isVerified &&
        verifiedInfo.yaroId.trim().toLowerCase() === String(value || '').trim().toLowerCase()
    );

    const handleInputChange = (nextVal: string) => {
        setErrorMsg('');
        setVerifiedInfo(null);
        onChange(nextVal, { yaroId: nextVal, isVerified: false });
    };

    const handleCheckYaroId = async () => {
        const clean = String(value || '').trim();
        if (!clean) {
            const msg = 'Please enter a Yaro ID first.';
            setErrorMsg(msg);
            toast.error(msg);
            return;
        }

        setChecking(true);
        setErrorMsg('');
        try {
            const res = await apiClient.get(`/api/recruitment/verify-yaro-id`, {
                params: { yaroId: clean },
            });
            const data = res?.data;
            if (res?.success && data?.verified) {
                const resolvedId = String(data.yaroId || data.userId || clean);
                const state: YaroIdVerifyState = {
                    yaroId: resolvedId,
                    isVerified: true,
                    userId: data.userId,
                    name: data.name || 'Yaro User',
                    userName: data.userName || '',
                    image: data.image || '',
                    role: data.role || 'user',
                };
                setVerifiedInfo(state);
                onChange(resolvedId, state);
                toast.success(`Verified Yaro ID: ${state.name} (${resolvedId})`);
            } else {
                const msg = res?.message || 'Yaro ID not found. Please check and try again.';
                setVerifiedInfo(null);
                setErrorMsg(msg);
                onChange(clean, { yaroId: clean, isVerified: false });
                toast.error(msg);
            }
        } catch (err: any) {
            const msg = err?.message || 'Unable to verify Yaro ID. Please enter a valid registered Yaro User ID.';
            setVerifiedInfo(null);
            setErrorMsg(msg);
            onChange(clean, { yaroId: clean, isVerified: false });
            toast.error(msg);
        } finally {
            setChecking(false);
        }
    };

    const isDark = variant === 'dark';

    return (
        <div className="space-y-1.5">
            <label
                className={
                    isDark
                        ? 'text-xs font-semibold text-white/90 block'
                        : 'block text-xs font-semibold text-slate-700 dark:text-slate-300'
                }
            >
                {label} {required ? <span className="text-rose-400">*</span> : null}
            </label>

            <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                    <input
                        type="text"
                        value={value}
                        onChange={(e) => handleInputChange(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                void handleCheckYaroId();
                            }
                        }}
                        placeholder="Enter Yaro User ID (e.g. 100001)"
                        required={required}
                        className={
                            isDark
                                ? `w-full bg-white/10 border ${
                                      isVerified
                                          ? 'border-emerald-400/70'
                                          : errorMsg
                                            ? 'border-rose-400/70'
                                            : 'border-white/25'
                                  } rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/40 focus:outline-none focus:ring-2 ${accentFocusClass}`
                                : `w-full px-4 py-2.5 rounded-xl border ${
                                      isVerified
                                          ? 'border-emerald-500'
                                          : errorMsg
                                            ? 'border-rose-500'
                                            : 'border-slate-200 dark:border-slate-700'
                                  } bg-white dark:bg-slate-800 text-sm font-medium text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 ${accentFocusClass}`
                        }
                    />
                    {isVerified ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    ) : null}
                </div>

                <button
                    type="button"
                    onClick={handleCheckYaroId}
                    disabled={checking || !String(value || '').trim()}
                    className={
                        isVerified
                            ? 'px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all shrink-0 disabled:opacity-50'
                            : isDark
                              ? 'px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition-all shrink-0 disabled:opacity-50 shadow-md'
                              : 'px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all shrink-0 disabled:opacity-50 shadow-sm'
                    }
                >
                    {checking ? (
                        <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            Checking...
                        </>
                    ) : isVerified ? (
                        <>
                            <ShieldCheck className="w-3.5 h-3.5" />
                            Verified
                        </>
                    ) : (
                        <>
                            <Search className="w-3.5 h-3.5" />
                            Check ID
                        </>
                    )}
                </button>
            </div>

            {isVerified && verifiedInfo ? (
                <div
                    className={
                        isDark
                            ? 'flex items-center gap-2 text-[11px] font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 rounded-lg px-3 py-1.5'
                            : 'flex items-center gap-2 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-700/40 rounded-lg px-3 py-1.5'
                    }
                >
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>
                        Verified Account: <strong className="underline">{verifiedInfo.name}</strong> • Yaro ID:{' '}
                        <span className="font-mono">{verifiedInfo.yaroId}</span>
                    </span>
                </div>
            ) : errorMsg ? (
                <div
                    className={
                        isDark
                            ? 'flex items-center gap-1.5 text-[11px] font-semibold text-rose-300 bg-rose-500/15 border border-rose-400/30 rounded-lg px-3 py-1.5'
                            : 'flex items-center gap-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-700/40 rounded-lg px-3 py-1.5'
                    }
                >
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{errorMsg}</span>
                </div>
            ) : (
                <p className={isDark ? 'text-[11px] text-amber-200/80' : 'text-[11px] text-amber-600 dark:text-amber-400'}>
                    {helperText}
                </p>
            )}
        </div>
    );
}
