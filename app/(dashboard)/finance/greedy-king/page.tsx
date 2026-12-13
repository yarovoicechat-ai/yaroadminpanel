'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Crown,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Coins,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
  PlusCircle,
  Download,
  FileText,
  Activity,
  CheckCircle2,
  XCircle,
  Search,
  Lock,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { apiClient } from '@/lib/apiClient';
import { API_ENDPOINTS } from '@/lib/apiEndpoints';
import { useAuth } from '@/contexts/AuthContext';
import { normalizeRbacRole } from '@/config/rbacMatrix';
import { toast } from 'sonner';

const tooltipStyle = {
  backgroundColor: 'rgba(13, 18, 34, 0.96)',
  border: '1px solid rgba(255, 255, 255, 0.14)',
  borderRadius: '14px',
  color: '#f8fafc',
  fontSize: '12px',
  padding: '10px 14px',
};

function fmtInt(value: unknown): string {
  return Math.trunc(Number(value || 0)).toLocaleString('en-IN');
}

function fmtInr(paise: unknown): string {
  const rupees = Number(paise || 0) / 100;
  return `₹${rupees.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function GreedyKingFinancialControlPage() {
  const { user } = useAuth();
  const canonicalRole = normalizeRbacRole(user?.role || '');
  const isAuthorized = canonicalRole === 'owner' || canonicalRole === 'superAdmin';

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'reports' | 'transactions' | 'expenses' | 'audit'>('overview');
  const [dashboard, setDashboard] = useState<any>(null);
  const [dailyReports, setDailyReports] = useState<any[]>([]);
  const [monthlyReports, setMonthlyReports] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [txTypeFilter, setTxTypeFilter] = useState('ALL');
  const [txCurrencyFilter, setTxCurrencyFilter] = useState('ALL');
  const [txSearch, setTxSearch] = useState('');
  const [reconciling, setReconciling] = useState(false);

  // Expense Modal / Form state
  const [isExpenseOpen, setIsExpenseOpen] = useState(false);
  const [expenseCategory, setExpenseCategory] = useState<'PAYMENT_FEE' | 'SERVER_INFRA' | 'OPERATIONAL' | 'OTHER'>('SERVER_INFRA');
  const [expenseCurrency, setExpenseCurrency] = useState<'INR_PAISE' | 'COINS'>('INR_PAISE');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseProvider, setExpenseProvider] = useState('');
  const [expenseDesc, setExpenseDesc] = useState('');
  const [submittingExpense, setSubmittingExpense] = useState(false);

  const loadAll = useCallback(async () => {
    if (!isAuthorized) return;
    try {
      setLoading(true);
      const txParams = new URLSearchParams();
      if (txTypeFilter !== 'ALL') txParams.set('type', txTypeFilter);
      if (txCurrencyFilter !== 'ALL') txParams.set('currency', txCurrencyFilter);
      if (txSearch.trim()) txParams.set('search', txSearch.trim());
      txParams.set('limit', '50');

      const [dashRes, dailyRes, monthlyRes, txRes, auditRes] = await Promise.all([
        apiClient.get<any>(API_ENDPOINTS.GREEDY_KING_FINANCIAL.DASHBOARD),
        apiClient.get<any>(`${API_ENDPOINTS.GREEDY_KING_FINANCIAL.DAILY}?limit=30`),
        apiClient.get<any>(`${API_ENDPOINTS.GREEDY_KING_FINANCIAL.MONTHLY}?limit=12`),
        apiClient.get<any>(`${API_ENDPOINTS.GREEDY_KING_FINANCIAL.TRANSACTIONS}?${txParams.toString()}`),
        apiClient.get<any>(`${API_ENDPOINTS.GREEDY_KING_FINANCIAL.AUDIT}?limit=50`),
      ]);

      setDashboard(dashRes?.data || null);
      setDailyReports(dailyRes?.data?.reports || []);
      setMonthlyReports(monthlyRes?.data?.months || []);
      setTransactions(txRes?.data?.transactions || []);
      setAuditLogs(auditRes?.data?.logs || []);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load Greedy King Financial Control data');
    } finally {
      setLoading(false);
    }
  }, [isAuthorized, txTypeFilter, txCurrencyFilter, txSearch]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleRunReconciliation = async () => {
    try {
      setReconciling(true);
      const res = await apiClient.post<any>(API_ENDPOINTS.GREEDY_KING_FINANCIAL.RECONCILE, {});
      const rec = res?.data?.reconciliation;
      if (rec?.reconciled) {
        toast.success(`IST Reconciliation Passed (${rec.istDateKey}): 0 discrepancies.`);
      } else {
        toast.warning(`Reconciliation detected ${rec?.mismatches?.length || 1} mismatch(es). Check audit log.`);
      }
      await loadAll();
    } catch (err: any) {
      toast.error(err?.message || 'Reconciliation failed');
    } finally {
      setReconciling(false);
    }
  };

  const handleSubmitExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(expenseAmount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      toast.error('Please enter a valid positive amount');
      return;
    }
    if (expenseDesc.trim().length < 3) {
      toast.error('Please enter a short description (at least 3 characters)');
      return;
    }

    try {
      setSubmittingExpense(true);
      const payload: any = {
        category: expenseCategory,
        currency: expenseCurrency,
        description: expenseDesc.trim(),
        provider: expenseProvider.trim(),
      };
      if (expenseCurrency === 'INR_PAISE') {
        payload.amountInrRupees = numeric;
        payload.amount = Math.round(numeric * 100);
      } else {
        payload.amount = Math.trunc(numeric);
      }

      await apiClient.post(API_ENDPOINTS.GREEDY_KING_FINANCIAL.EXPENSES, payload);
      toast.success('Expense recorded & daily net profit updated');
      setIsExpenseOpen(false);
      setExpenseAmount('');
      setExpenseDesc('');
      setExpenseProvider('');
      await loadAll();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to record expense');
    } finally {
      setSubmittingExpense(false);
    }
  };

  const handleExportDailyCsv = () => {
    if (!dailyReports.length) {
      toast.info('No daily reports available to export');
      return;
    }
    const headers = [
      'IST_Date',
      'Status',
      'Rounds',
      'Total_Betting_Coins',
      'Total_Winning_Payout_Coins',
      'Total_Refunds_Coins',
      'Coins_Expenses',
      'Recognized_Revenue_Coins',
      'Actual_Net_Profit_Coins',
      'Actual_Margin_Pct',
      'INR_Expenses_Rupees',
      'INR_Net_Profit_Rupees',
    ];
    const rows = dailyReports.map((d) => [
      d.istDateKey,
      d.reportStatus,
      d.roundsCount,
      d.totalValidBetsAmount,
      d.totalWinningPayouts,
      d.totalRefunds,
      (d.paymentFeesCoins || 0) + (d.serverInfraExpensesCoins || 0) + (d.otherOperationalExpensesCoins || 0),
      d.recognizedRevenueCoins,
      d.actualNetProfitCoins,
      d.actualNetProfitMarginPct,
      (((d.paymentFeesInrPaise || 0) + (d.serverInfraExpensesInrPaise || 0) + (d.otherOperationalExpensesInrPaise || 0)) / 100).toFixed(2),
      ((d.actualNetProfitInrPaise || 0) / 100).toFixed(2),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `greedy_king_daily_financials_${dashboard?.istDateKey || 'report'}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Daily IST financial report exported');
  };

  if (!isAuthorized) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400">
          <Lock className="w-10 h-10" />
        </div>
        <h1 className="text-2xl font-bold text-white">Owner & Super Admin Access Only</h1>
        <p className="text-sm text-slate-400 max-w-md">
          Only authorized Owner and Super Admin roles can access Greedy King Financial Control.
        </p>
      </div>
    );
  }

  const today = dashboard?.today || {};
  const inr = dashboard?.inrLedger || {};
  const monitor = dashboard?.monitor || {};
  const theory = dashboard?.theoreticalAnalysis || {};
  const dailySeries = dashboard?.charts?.dailySeries || [];
  const monthlySeries = dashboard?.charts?.monthlyTrend || [];
  const alerts: any[] = monitor?.alerts || [];

  const targetProgress = Math.max(0, Math.min(100, Number(today.targetProgressPct || 0)));
  const isAtTarget = Number(today.actualNetProfitMarginPct || 0) >= 40;

  return (
    <div className="space-y-6 pb-12 text-slate-100">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
              <Crown className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                  Greedy King Financial Control
                </h1>
                <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30 text-[11px]">
                  IST (Asia/Kolkata): {dashboard?.istDateKey || 'Today'}
                </Badge>
                <Badge className="bg-emerald-500/15 text-emerald-300 border-emerald-500/30 text-[11px]">
                  Fair RNG Enforced
                </Badge>
              </div>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                24-Hour IST Net Profit Accounting, Payout Budget Guard, and Strict Separation of Game Coins vs Real-Money INR.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={loadAll}
            disabled={loading}
            className="border-white/10 bg-slate-900/70 text-slate-200 hover:bg-slate-800"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRunReconciliation}
            disabled={reconciling}
            className="border-cyan-500/30 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20"
          >
            <ShieldCheck className="w-4 h-4 mr-2" />
            {reconciling ? 'Verifying...' : 'Run Reconciliation'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportDailyCsv}
            className="border-white/10 bg-slate-900/70 text-slate-200 hover:bg-slate-800"
          >
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
          <Button
            size="sm"
            onClick={() => setIsExpenseOpen(true)}
            className="bg-gradient-to-r from-amber-500 to-rose-500 text-white font-bold hover:brightness-110"
          >
            <PlusCircle className="w-4 h-4 mr-2" />
            Record Expense
          </Button>
        </div>
      </div>

      {/* Primary KPI Grid — Virtual Game Currency (COINS) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-slate-900/70 border-white/10">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Total Daily Betting</span>
              <Coins className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-2xl font-black text-white mt-2 font-mono">
              {fmtInt(today.totalDailyBettingCoins)} <span className="text-xs font-semibold text-amber-400">Coins</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              {fmtInt(today.totalValidBetsCount)} valid bets • {fmtInt(today.roundsCount)} rounds
            </p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/70 border-white/10">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Total Winning Payout</span>
              <TrendingDown className="w-4 h-4 text-rose-400" />
            </div>
            <div className="text-2xl font-black text-rose-300 mt-2 font-mono">
              {fmtInt(today.totalWinningPayoutCoins)} <span className="text-xs font-semibold">Coins</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Losing Bets: {fmtInt(today.totalLosingBetsCoins)} Coins
            </p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/70 border-white/10">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Total Refunds & Cancelled</span>
              <Activity className="w-4 h-4 text-amber-300" />
            </div>
            <div className="text-2xl font-black text-amber-300 mt-2 font-mono">
              {fmtInt(today.totalRefundsCoins)} <span className="text-xs font-semibold">Coins</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              {fmtInt(today.cancelledBetsCount)} refunded / cancelled entries
            </p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/70 border-white/10">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Total Expenses (Separated Currencies)</span>
              <DollarSign className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="text-2xl font-black text-cyan-300 mt-2 font-mono">
              {fmtInr((inr.totalExpensesInrPaise || 0))}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              + {fmtInt(today.totalExpensesCoins)} Coins ops • Strict INR/Coins isolation
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Revenue, Net Profit, Margin % & 40% Target Progress */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-slate-900/70 border-white/10">
          <CardContent className="p-4">
            <p className="text-xs text-slate-400">Gross Revenue (Recognized Game Stakes)</p>
            <div className="text-2xl font-black text-white mt-2 font-mono">
              {fmtInt(today.grossRevenueCoins)} <span className="text-xs text-amber-400">Coins</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              INR Real Revenue Bucket: {fmtInr(inr.recognizedRevenueInrPaise || 0)}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/70 border-white/10">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Actual Net Profit</span>
              <TrendingUp className={`w-4 h-4 ${Number(today.actualNetProfitCoins || 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`} />
            </div>
            <div
              className={`text-2xl font-black mt-2 font-mono ${
                Number(today.actualNetProfitCoins || 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {Number(today.actualNetProfitCoins || 0) >= 0 ? '+' : ''}
              {fmtInt(today.actualNetProfitCoins)} <span className="text-xs">Coins</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              INR Bucket Net: {fmtInr(inr.actualNetProfitInrPaise || 0)}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/70 border-white/10">
          <CardContent className="p-4">
            <p className="text-xs text-slate-400">Actual Net Profit Percentage</p>
            <div className={`text-2xl font-black mt-2 font-mono ${isAtTarget ? 'text-emerald-400' : 'text-amber-300'}`}>
              {Number(today.actualNetProfitMarginPct || 0).toFixed(2)}%
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Variance vs 40% target: {Number(today.varianceFromTargetPct || 0) >= 0 ? '+' : ''}
              {Number(today.varianceFromTargetPct || 0).toFixed(2)}%
            </p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/70 border-white/10">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>40% Target Progress</span>
              <span className="font-mono font-bold text-white">{targetProgress.toFixed(1)}%</span>
            </div>
            <div className="w-full h-3 rounded-full bg-slate-800 overflow-hidden mt-3 border border-white/5">
              <div
                className={`h-full transition-all duration-500 ${
                  isAtTarget
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                    : 'bg-gradient-to-r from-amber-500 to-rose-500'
                }`}
                style={{ width: `${targetProgress}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-400 mt-2">
              Prize Budget: {fmtInt(today.prizeBudgetCoins)} Coins • Halted Rounds: {fmtInt(today.haltedRoundsCount)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Honest Mathematical Reality & Integrity Notice + 24h Monitor Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="bg-amber-500/5 border-amber-500/25">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-amber-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              Mathematical Profitability Model (40% Is Target, Not Guaranteed)
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-300 space-y-2">
            <p className="leading-relaxed">
              {theory.explanation ||
                'Evaluating Greedy King published multipliers [5x..45x] with independent verifiable RNG.'}
            </p>
            <div className="flex flex-wrap gap-3 pt-1 text-[11px]">
              <span className="px-2.5 py-1 rounded-lg bg-slate-900/80 border border-white/10">
                Current Uniform Margin: <strong className="text-rose-300">{theory.uniformTheoreticalMarginPct ?? '-2.12'}%</strong>
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-slate-900/80 border border-white/10">
                Equal-EV Optimal Static Margin Ceiling: <strong className="text-amber-300">{theory.optimalEqualRtpMaxHouseMarginPct ?? '2.81'}%</strong>
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-slate-900/80 border border-white/10">
                RNG Mode: <strong className="text-emerald-300">Zero Outcome Manipulation</strong>
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/70 border-white/10">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-400" />
              24-Hour Financial Monitor Alerts (IST)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {alerts.length === 0 ? (
              <div className="p-3 rounded-xl bg-slate-950/60 border border-white/5 text-slate-400 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                No betting/payout activity recorded yet for today&apos;s IST accounting window.
              </div>
            ) : (
              alerts.map((al, idx) => (
                <div
                  key={`${al.code}-${idx}`}
                  className={`p-2.5 rounded-xl border flex items-start gap-2.5 ${
                    al.severity === 'CRITICAL'
                      ? 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                      : al.severity === 'WARNING'
                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                      : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                  }`}
                >
                  {al.severity === 'INFO' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="font-bold text-[11px] tracking-wide uppercase">{al.code.replace(/_/g, ' ')}</div>
                    <div className="text-slate-200 mt-0.5">{al.message}</div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Section Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
        {[
          { id: 'overview', label: 'Charts & Payout Math' },
          { id: 'reports', label: 'Daily & Monthly Reports' },
          { id: 'transactions', label: 'Transactions Ledger' },
          { id: 'expenses', label: 'Operating Expenses' },
          { id: 'audit', label: 'Immutable Audit Logs' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === tab.id
                ? 'bg-gradient-to-r from-amber-500/25 to-purple-500/25 text-white border border-amber-500/40'
                : 'bg-slate-900/60 text-slate-400 hover:text-white border border-white/5'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: CHARTS & PAYOUT MATH */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Chart 1: Daily Betting vs Payout */}
            <Card className="bg-slate-900/70 border-white/10">
              <CardHeader>
                <CardTitle className="text-sm font-bold text-white">Daily Betting vs Payout (Coins · IST)</CardTitle>
                <CardDescription className="text-xs text-slate-400">
                  Daily wagering inflow vs player winning payouts
                </CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                {dailySeries.length === 0 ? (
                  <div className="flex items-center justify-center h-full text-xs text-slate-500">
                    No daily betting vs payout data recorded yet.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dailySeries}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.06)" />
                      <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
                      <YAxis stroke="#64748b" fontSize={11} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Bar dataKey="bettingCoins" name="Total Betting" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="payoutCoins" name="Winning Payout" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="refundsCoins" name="Refunds" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            {/* Chart 2: Daily Net Profit */}
            <Card className="bg-slate-900/70 border-white/10">
              <CardHeader>
                <CardTitle className="text-sm font-bold text-white">Daily Net Profit (Coins · IST)</CardTitle>
                <CardDescription className="text-xs text-slate-400">
                  Recognized Revenue - Payouts - Refunds - Fees - Expenses
                </CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                {dailySeries.length === 0 ? (
                  <div className="flex items-center justify-center h-full text-xs text-slate-500">
                    No daily net profit history recorded yet.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dailySeries}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.06)" />
                      <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
                      <YAxis stroke="#64748b" fontSize={11} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <ReferenceLine y={0} stroke="#94a3b8" strokeDasharray="3 3" />
                      <Bar dataKey="netProfitCoins" name="Net Profit (Coins)" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            {/* Chart 3: Monthly Profit Trend */}
            <Card className="bg-slate-900/70 border-white/10">
              <CardHeader>
                <CardTitle className="text-sm font-bold text-white">Monthly Profit Trend (Coins)</CardTitle>
                <CardDescription className="text-xs text-slate-400">
                  Aggregated monthly performance across preserved IST summaries
                </CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                {monthlySeries.length === 0 ? (
                  <div className="flex items-center justify-center h-full text-xs text-slate-500">
                    No monthly profit trend data recorded yet.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={monthlySeries}>
                      <defs>
                        <linearGradient id="gkMonthlyProfit" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.55} />
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.06)" />
                      <XAxis dataKey="month" stroke="#64748b" fontSize={11} />
                      <YAxis stroke="#64748b" fontSize={11} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Area
                        type="monotone"
                        dataKey="actualNetProfitCoins"
                        name="Monthly Net Profit (Coins)"
                        stroke="#10b981"
                        strokeWidth={2.5}
                        fill="url(#gkMonthlyProfit)"
                      />
                      <Area
                        type="monotone"
                        dataKey="totalBettingCoins"
                        name="Monthly Wagered (Coins)"
                        stroke="#8b5cf6"
                        strokeWidth={2}
                        fillOpacity={0.1}
                        fill="#8b5cf6"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            {/* Chart 4: Actual Profit Margin vs 40% Target */}
            <Card className="bg-slate-900/70 border-white/10">
              <CardHeader>
                <CardTitle className="text-sm font-bold text-white">Actual Profit Margin vs 40% Target (%)</CardTitle>
                <CardDescription className="text-xs text-slate-400">
                  Daily achieved net profit margin compared against the 40% benchmark
                </CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                {dailySeries.length === 0 ? (
                  <div className="flex items-center justify-center h-full text-xs text-slate-500">
                    No margin comparison data available yet.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={dailySeries}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.06)" />
                      <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
                      <YAxis stroke="#64748b" fontSize={11} tickFormatter={(v) => `${v}%`} />
                      <Tooltip contentStyle={tooltipStyle} formatter={(val: any) => `${val}%`} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <ReferenceLine
                        y={40}
                        stroke="#f59e0b"
                        strokeDasharray="6 4"
                        label={{ value: '40% Target', fill: '#fbbf24', fontSize: 11, position: 'insideTopRight' }}
                      />
                      <Line
                        type="monotone"
                        dataKey="profitMarginPct"
                        name="Actual Net Margin %"
                        stroke="#06b6d4"
                        strokeWidth={2.5}
                        dot={{ r: 3 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>

          {/* PayoutCalculator Published Rules & Odds Breakdown */}
          <Card className="bg-slate-900/70 border-white/10">
            <CardHeader>
              <CardTitle className="text-sm font-bold text-white">
                PayoutCalculator Verification Table (Published Fixed Multipliers & Static Fair RNG)
              </CardTitle>
              <CardDescription className="text-xs text-slate-400">
                Fixed pre-round rules & weights — never changed dynamically based on player bets or profit target.
              </CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="text-slate-400 border-b border-white/10">
                  <tr>
                    <th className="py-2 pr-4">Spot</th>
                    <th className="py-2 pr-4">Published Multiplier</th>
                    <th className="py-2 pr-4">Static Weight</th>
                    <th className="py-2 pr-4">Hit Probability</th>
                    <th className="py-2 pr-4">Expected RTP %</th>
                    <th className="py-2">Theoretical House Edge %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {(theory.spots || []).map((sp: any) => (
                    <tr key={sp.spotId}>
                      <td className="py-2.5 pr-4 font-semibold text-white">{sp.displayName}</td>
                      <td className="py-2.5 pr-4 font-mono text-amber-300">{sp.multiplier}x</td>
                      <td className="py-2.5 pr-4 font-mono">{sp.weight} / {theory.publishedTotalWeight}</td>
                      <td className="py-2.5 pr-4 font-mono">{sp.probabilityPct}%</td>
                      <td className="py-2.5 pr-4 font-mono">{sp.expectedRtpPct}%</td>
                      <td
                        className={`py-2.5 font-mono font-bold ${
                          sp.houseEdgePct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {sp.houseEdgePct}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 2: DAILY & MONTHLY REPORTS */}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          <Card className="bg-slate-900/70 border-white/10">
            <CardHeader>
              <CardTitle className="text-sm font-bold text-white">Daily IST Reports (12:00 AM - 11:59:59 PM IST)</CardTitle>
              <CardDescription className="text-xs text-slate-400">
                Historical IST daily summaries are preserved permanently after each midnight reset.
              </CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="text-slate-400 border-b border-white/10">
                  <tr>
                    <th className="py-2 pr-4">IST Date</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Rounds</th>
                    <th className="py-2 pr-4 text-right">Betting (Coins)</th>
                    <th className="py-2 pr-4 text-right">Payout (Coins)</th>
                    <th className="py-2 pr-4 text-right">Refunds</th>
                    <th className="py-2 pr-4 text-right">INR Expenses</th>
                    <th className="py-2 pr-4 text-right">Net Profit (Coins)</th>
                    <th className="py-2 text-right">Margin %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {dailyReports.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-6 text-center text-slate-500">
                        No daily IST reports found.
                      </td>
                    </tr>
                  ) : (
                    dailyReports.map((r) => (
                      <tr key={r._id || r.istDateKey}>
                        <td className="py-2.5 pr-4 font-mono font-bold text-white">{r.istDateKey}</td>
                        <td className="py-2.5 pr-4">
                          <Badge
                            className={
                              r.reportStatus === 'FINALIZED'
                                ? 'bg-slate-700/50 text-slate-200 border-slate-600'
                                : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            }
                          >
                            {r.reportStatus}
                          </Badge>
                        </td>
                        <td className="py-2.5 pr-4 font-mono">{fmtInt(r.roundsCount)}</td>
                        <td className="py-2.5 pr-4 text-right font-mono">{fmtInt(r.totalValidBetsAmount)}</td>
                        <td className="py-2.5 pr-4 text-right font-mono text-rose-300">{fmtInt(r.totalWinningPayouts)}</td>
                        <td className="py-2.5 pr-4 text-right font-mono text-amber-300">{fmtInt(r.totalRefunds)}</td>
                        <td className="py-2.5 pr-4 text-right font-mono text-cyan-300">
                          {fmtInr((r.paymentFeesInrPaise || 0) + (r.serverInfraExpensesInrPaise || 0) + (r.otherOperationalExpensesInrPaise || 0))}
                        </td>
                        <td
                          className={`py-2.5 pr-4 text-right font-mono font-bold ${
                            r.actualNetProfitCoins >= 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {fmtInt(r.actualNetProfitCoins)}
                        </td>
                        <td className="py-2.5 text-right font-mono font-bold">
                          {Number(r.actualNetProfitMarginPct || 0).toFixed(2)}%
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>

          <Card className="bg-slate-900/70 border-white/10">
            <CardHeader>
              <CardTitle className="text-sm font-bold text-white">Monthly Reports (IST Calendar Months)</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="text-slate-400 border-b border-white/10">
                  <tr>
                    <th className="py-2 pr-4">Month</th>
                    <th className="py-2 pr-4">Active Days</th>
                    <th className="py-2 pr-4 text-right">Betting (Coins)</th>
                    <th className="py-2 pr-4 text-right">Payout (Coins)</th>
                    <th className="py-2 pr-4 text-right">Refunds (Coins)</th>
                    <th className="py-2 pr-4 text-right">INR Expenses</th>
                    <th className="py-2 pr-4 text-right">Net Profit (Coins)</th>
                    <th className="py-2 text-right">Net Margin %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {monthlyReports.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-6 text-center text-slate-500">
                        No monthly reports available yet.
                      </td>
                    </tr>
                  ) : (
                    monthlyReports.map((m) => (
                      <tr key={m.month}>
                        <td className="py-2.5 pr-4 font-mono font-bold text-white">{m.month}</td>
                        <td className="py-2.5 pr-4 font-mono">{m.daysCount}</td>
                        <td className="py-2.5 pr-4 text-right font-mono">{fmtInt(m.totalBettingCoins)}</td>
                        <td className="py-2.5 pr-4 text-right font-mono text-rose-300">{fmtInt(m.totalWinningPayoutCoins)}</td>
                        <td className="py-2.5 pr-4 text-right font-mono text-amber-300">{fmtInt(m.totalRefundsCoins)}</td>
                        <td className="py-2.5 pr-4 text-right font-mono text-cyan-300">
                          ₹{Number(m.totalExpensesInrRupees || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-2.5 pr-4 text-right font-mono font-bold text-emerald-400">
                          {fmtInt(m.actualNetProfitCoins)}
                        </td>
                        <td className="py-2.5 text-right font-mono font-bold">{Number(m.profitMarginPct || 0).toFixed(2)}%</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 3: TRANSACTIONS LEDGER */}
      {activeTab === 'transactions' && (
        <Card className="bg-slate-900/70 border-white/10">
          <CardHeader>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <CardTitle className="text-sm font-bold text-white">Immutable GameFinancialTransaction Ledger</CardTitle>
                <CardDescription className="text-xs text-slate-400">
                  Unique transaction references & idempotency keys preventing duplicate entries
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  <Input
                    value={txSearch}
                    onChange={(e) => setTxSearch(e.target.value)}
                    placeholder="Search txRef, roundId..."
                    className="pl-8 h-9 text-xs bg-slate-950/70 border-white/10 w-48"
                  />
                </div>
                <select
                  value={txTypeFilter}
                  onChange={(e) => setTxTypeFilter(e.target.value)}
                  className="h-9 px-2.5 rounded-lg bg-slate-950/70 border border-white/10 text-xs text-slate-200"
                >
                  <option value="ALL">All Types</option>
                  <option value="BET">BET</option>
                  <option value="WIN">WIN</option>
                  <option value="REFUND">REFUND</option>
                  <option value="CANCELLED_BET">CANCELLED_BET</option>
                </select>
                <select
                  value={txCurrencyFilter}
                  onChange={(e) => setTxCurrencyFilter(e.target.value)}
                  className="h-9 px-2.5 rounded-lg bg-slate-950/70 border border-white/10 text-xs text-slate-200"
                >
                  <option value="ALL">All Currencies</option>
                  <option value="COINS">COINS</option>
                  <option value="BEANS">BEANS</option>
                  <option value="INR_PAISE">INR_PAISE</option>
                </select>
              </div>
            </div>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-slate-400 border-b border-white/10">
                <tr>
                  <th className="py-2 pr-3">Tx Ref</th>
                  <th className="py-2 pr-3">IST Date</th>
                  <th className="py-2 pr-3">Type</th>
                  <th className="py-2 pr-3">Currency</th>
                  <th className="py-2 pr-3 text-right">Amount</th>
                  <th className="py-2 pr-3">Spot / Mult</th>
                  <th className="py-2 pr-3">Round</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-6 text-center text-slate-500">
                      No matching financial transactions found.
                    </td>
                  </tr>
                ) : (
                  transactions.map((tx) => (
                    <tr key={tx._id || tx.txRef}>
                      <td className="py-2.5 pr-3 font-mono text-cyan-300">{tx.txRef}</td>
                      <td className="py-2.5 pr-3 font-mono">{tx.istDateKey}</td>
                      <td className="py-2.5 pr-3 font-bold">{tx.type}</td>
                      <td className="py-2.5 pr-3 font-mono text-slate-300">{tx.currency}</td>
                      <td className="py-2.5 pr-3 text-right font-mono font-bold text-white">
                        {tx.currency === 'INR_PAISE' ? fmtInr(tx.amount) : fmtInt(tx.amount)}
                      </td>
                      <td className="py-2.5 pr-3">{tx.betTarget || '—'} {tx.multiplier ? `(${tx.multiplier}x)` : ''}</td>
                      <td className="py-2.5 pr-3 font-mono text-slate-400">{tx.roundId || `r${tx.roundNumber}`}</td>
                      <td className="py-2.5">
                        <Badge className="bg-emerald-500/15 text-emerald-300 border-emerald-500/30">{tx.status}</Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* TAB 4: OPERATING EXPENSES */}
      {activeTab === 'expenses' && (
        <Card className="bg-slate-900/70 border-white/10">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-sm font-bold text-white">Recorded Payment Fees & Operational Expenses</CardTitle>
              <CardDescription className="text-xs text-slate-400">
                Payment Fees, Server/Infrastructure, and Other Operational Costs tracked per IST day
              </CardDescription>
            </div>
            <Button size="sm" onClick={() => setIsExpenseOpen(true)} className="bg-amber-500 text-slate-950 font-bold">
              <PlusCircle className="w-4 h-4 mr-1.5" /> Add Expense
            </Button>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-slate-400 border-b border-white/10">
                <tr>
                  <th className="py-2 pr-3">Expense Ref</th>
                  <th className="py-2 pr-3">IST Date</th>
                  <th className="py-2 pr-3">Category</th>
                  <th className="py-2 pr-3">Currency</th>
                  <th className="py-2 pr-3 text-right">Amount</th>
                  <th className="py-2 pr-3">Provider</th>
                  <th className="py-2">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {(dashboard?.recentExpenses || []).length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-slate-500">
                      No expenses recorded yet.
                    </td>
                  </tr>
                ) : (
                  (dashboard?.recentExpenses || []).map((ex: any) => (
                    <tr key={ex._id || ex.expenseRef}>
                      <td className="py-2.5 pr-3 font-mono text-amber-300">{ex.expenseRef}</td>
                      <td className="py-2.5 pr-3 font-mono">{ex.istDateKey}</td>
                      <td className="py-2.5 pr-3 font-bold">{ex.category}</td>
                      <td className="py-2.5 pr-3 font-mono">{ex.currency}</td>
                      <td className="py-2.5 pr-3 text-right font-mono font-bold text-white">
                        {ex.currency === 'INR_PAISE' ? fmtInr(ex.amount) : fmtInt(ex.amount)}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-400">{ex.provider || '—'}</td>
                      <td className="py-2.5 text-slate-300">{ex.description}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* TAB 5: AUDIT LOGS */}
      {activeTab === 'audit' && (
        <Card className="bg-slate-900/70 border-white/10">
          <CardHeader>
            <CardTitle className="text-sm font-bold text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-purple-400" />
              Immutable GameProfitAuditLog
            </CardTitle>
            <CardDescription className="text-xs text-slate-400">
              Append-only SHA-256 verified trace of every bet, payout, refund, round settlement, budget halt, and rollover
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {auditLogs.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500">No audit entries logged yet.</div>
            ) : (
              auditLogs.map((log) => (
                <div
                  key={log._id || log.auditId}
                  className="p-3 rounded-xl bg-slate-950/70 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-cyan-400 font-bold">{log.auditId}</span>
                      <Badge
                        className={
                          log.severity === 'CRITICAL'
                            ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                            : log.severity === 'WARNING'
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                            : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                        }
                      >
                        {log.eventType}
                      </Badge>
                      <span className="text-[11px] text-slate-500 font-mono">IST: {log.istDateKey}</span>
                    </div>
                    <p className="text-slate-200">{log.details}</p>
                    <p className="text-[10px] text-slate-500 font-mono">
                      Hash: {String(log.integrityHash || '').slice(0, 24)}...
                      {log.roundId ? ` • Round: ${log.roundId}` : ''}
                    </p>
                  </div>
                  <div className="text-[11px] text-slate-400 shrink-0 font-mono">
                    {log.createdAt ? new Date(log.createdAt).toLocaleString('en-IN') : ''}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      {/* RECORD EXPENSE MODAL */}
      {isExpenseOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0d1222] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Record Greedy King Expense</h2>
              <button
                type="button"
                onClick={() => setIsExpenseOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmitExpense} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Category</label>
                  <select
                    value={expenseCategory}
                    onChange={(e) => setExpenseCategory(e.target.value as any)}
                    className="w-full h-10 px-3 rounded-lg bg-slate-950 border border-white/10 text-white"
                  >
                    <option value="PAYMENT_FEE">Payment / Gateway Fee</option>
                    <option value="SERVER_INFRA">Server & Infra Cost</option>
                    <option value="OPERATIONAL">Operational Expense</option>
                    <option value="OTHER">Other Expense</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Accounting Currency</label>
                  <select
                    value={expenseCurrency}
                    onChange={(e) => setExpenseCurrency(e.target.value as any)}
                    className="w-full h-10 px-3 rounded-lg bg-slate-950 border border-white/10 text-white"
                  >
                    <option value="INR_PAISE">INR (₹ Real Money)</option>
                    <option value="COINS">Coins (Virtual Units)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">
                  Amount ({expenseCurrency === 'INR_PAISE' ? '₹ Rupees' : 'Integer Coins'}) *
                </label>
                <Input
                  type="number"
                  step={expenseCurrency === 'INR_PAISE' ? '0.01' : '1'}
                  min="1"
                  required
                  value={expenseAmount}
                  onChange={(e) => setExpenseAmount(e.target.value)}
                  placeholder={expenseCurrency === 'INR_PAISE' ? 'e.g. 1250.00' : 'e.g. 5000'}
                  className="bg-slate-950 border-white/10 text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Vendor / Provider</label>
                <Input
                  value={expenseProvider}
                  onChange={(e) => setExpenseProvider(e.target.value)}
                  placeholder="e.g. Razorpay / AWS / Cloudflare"
                  className="bg-slate-950 border-white/10 text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Description *</label>
                <textarea
                  rows={3}
                  required
                  value={expenseDesc}
                  onChange={(e) => setExpenseDesc(e.target.value)}
                  placeholder="Explain the expense clearly for audit history..."
                  className="w-full rounded-lg bg-slate-950 border border-white/10 p-3 text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsExpenseOpen(false)}
                  className="border-white/10 text-slate-300"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submittingExpense}
                  className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold"
                >
                  {submittingExpense ? 'Saving...' : 'Save Expense'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
