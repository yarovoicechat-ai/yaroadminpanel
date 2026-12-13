'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Link from 'next/link';
import {
    Search, RefreshCw, FileSpreadsheet, Filter,
    CheckCircle2, XCircle, Eye, EyeOff, ChevronDown, ChevronUp,
    Copy, ZoomIn, ZoomOut, RotateCw, Download, X,
    ArrowUpDown, ArrowRightLeft, ChevronLeft, ChevronRight, Play, Pause,
    Mic, FileText, Video, Plus, Shield, Key
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/apiClient';
import { fetchRequestRecords, extractRequestRecords } from '@/lib/requestRecords';
import { useAuth } from '@/contexts/AuthContext';
import { ApprovalSuccessDialog, ApprovalCredentials } from '@/components/requests/ApprovalSuccessDialog';
import { DeleteRequestButton } from '@/components/requests/DeleteRequestButton';
import { PromoteTransferModal, PromoteTransferTarget } from '@/components/dashboard/PromoteTransferModal';
import { canViewRequestSecrets, redactApprovalCredentials, ManagedRequestRole } from '@/lib/requestVisibility';
import { normalizeRbacRole } from '@/config/rbacMatrix';
import { collectRequestDocuments, documentFileType, requestDocumentUrl, sanitizeDocumentUrl, NormalizedRequestDoc } from '@/lib/documentFiles';
import { extractAllSubmittedFormFields, FormFieldDisplayItem } from '@/lib/requestFormFields';

export interface UnifiedRequestRow {
    id: string;
    srNo: number;
    invitedBy: string;
    name: string;
    agencyName?: string;
    profilePhoto?: string;
    meethiChatId: string;
    username: string;
    gender: string;
    age: number | string;
    email: string;
    mobile: string;
    country: string;
    state: string;
    district: string;
    city: string;
    fullAddress: string;
    registrationDate: string;
    rawCreatedAt: string;
    aadhaarFront: string;
    aadhaarBack: string;
    panCard: string;
    selfieWithIdCard: string;
    password?: string;
    voiceAudioUrl: string;
    videoUrl: string;
    resumeUrl: string;
    allDocuments: NormalizedRequestDoc[];
    extraFormFields: FormFieldDisplayItem[];
    roleCode: string;
    status: 'pending' | 'approved' | 'rejected' | 'active';
    rawItem: any;
}

export interface UnifiedRoleRequestsProps {
    roleTitle: string;
    roleKey: string;
    requestType: string;
    extraQueryParams?: Record<string, string>;
    recruitmentRoleSlug?: string;
    createHref?: string;
    createLabel?: string;
    accentGradient?: string;
}

const resolveFileUrl = (val?: any): string => {
    if (!val) return '';
    const s = String(val).trim();
    if (!s || s === 'null' || s === 'undefined') return '';
    if (s.startsWith('http://') || s.startsWith('https://') || s.startsWith('data:')) return s;
    const base = process.env.NEXT_PUBLIC_API_URL || 'https://api.yaroapp.in';
    return `${base.replace(/\/$/, '')}/${s.replace(/^\//, '')}`;
};

const pickDocumentUrl = (docs: any[], patterns: RegExp[]): string => {
    if (!Array.isArray(docs)) return '';
    for (const pat of patterns) {
        const match = docs.find((d) =>
            pat.test(String(d?.documentType || '')) || pat.test(String(d?.name || ''))
        );
        if (match?.url) return resolveFileUrl(match.url);
    }
    return '';
};

function InlineAudioPlayer({ url }: { url: string }) {
    const [playing, setPlaying] = useState(false);
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const toggle = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (!audioRef.current) return;
        if (playing) {
            audioRef.current.pause();
            setPlaying(false);
        } else {
            document.querySelectorAll('audio').forEach((a) => a.pause());
            audioRef.current.play().then(() => setPlaying(true)).catch(() => toast.error('Cannot play audio'));
        }
    };
    return (
        <div className="inline-flex items-center gap-1.5 bg-slate-800 px-2.5 py-1.5 rounded-lg border border-slate-700">
            <audio ref={audioRef} src={url} onEnded={() => setPlaying(false)} onPause={() => setPlaying(false)} preload="none" />
            <button
                type="button"
                onClick={toggle}
                className="w-6 h-6 rounded-md bg-blue-600 text-white flex items-center justify-center"
                title={playing ? 'Pause' : 'Play Voice'}
            >
                {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 ml-0.5" />}
            </button>
            <span className="text-[11px] text-slate-200 font-semibold">Voice</span>
            <a href={url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="text-slate-400 hover:text-blue-400">
                <Download className="w-3 h-3" />
            </a>
        </div>
    );
}

export default function UnifiedRoleRequestsPage({
    roleTitle,
    roleKey,
    requestType,
    extraQueryParams,
    recruitmentRoleSlug,
    createHref,
    createLabel,
    accentGradient = 'from-indigo-400 via-purple-400 to-pink-400',
}: UnifiedRoleRequestsProps) {
    const { user: currentUser } = useAuth();
    const canonicalActorRole = normalizeRbacRole(currentUser?.role || 'user');
    const canPromoteOrTransfer = canonicalActorRole === 'owner' || canonicalActorRole === 'operator';
    const mappedVisibilityRole: ManagedRequestRole =
        roleKey === 'agency' ? 'agency' : roleKey === 'host' ? 'host' : roleKey === 'customer-support' ? 'customerSupport' : 'admin';
    const canViewSecrets = canViewRequestSecrets(currentUser?.role, mappedVisibilityRole);

    const [requests, setRequests] = useState<UnifiedRequestRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

    // Search & Filters (exact same filter suite as Host Requests)
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [genderFilter, setGenderFilter] = useState('all');
    const [countryFilter, setCountryFilter] = useState('all');
    const [stateFilter, setStateFilter] = useState('all');
    const [districtFilter, setDistrictFilter] = useState('all');
    const [dateFilter, setDateFilter] = useState('all');
    const [filtersExpanded, setFiltersExpanded] = useState(false);

    // Sorting & Pagination
    const [sortColumn, setSortColumn] = useState<keyof UnifiedRequestRow>('srNo');
    const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    // Details drawer, Lightbox & Approval dialog
    const [selectedReq, setSelectedReq] = useState<UnifiedRequestRow | null>(null);
    const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({});
    const togglePasswordVisibility = (id: string) => {
        setShowPasswords((prev) => ({ ...prev, [id]: !prev[id] }));
    };
    const [lightbox, setLightbox] = useState<{ open: boolean; url: string; title: string; zoom: number; rotate: number }>({
        open: false,
        url: '',
        title: '',
        zoom: 1,
        rotate: 0,
    });
    const [approvalDialog, setApprovalDialog] = useState<{
        credentials: ApprovalCredentials | null;
        applicantName: string;
    }>({ credentials: null, applicantName: '' });
    const [promoteTransferState, setPromoteTransferState] = useState<{
        open: boolean;
        mode: 'role' | 'transfer';
        target: PromoteTransferTarget | null;
    }>({ open: false, mode: 'role', target: null });

    const openPromoteTransfer = (req: UnifiedRequestRow, mode: 'role' | 'transfer') => {
        setPromoteTransferState({
            open: true,
            mode,
            target: {
                kind: 'request',
                id: req.id,
                name: req.name,
                currentRole: String(req.rawItem?.role || req.rawItem?.data?.role || roleKey || req.rawItem?.requestType || 'host'),
                userId: req.meethiChatId !== '—' ? req.meethiChatId : undefined,
                currentParentLabel: req.invitedBy,
            },
        });
    };

    const fetchRequests = useCallback(async (silent = false) => {
        if (silent) setIsRefreshing(true);
        else setLoading(true);
        try {
            const queryParams = { requestType, ...(extraQueryParams || {}) };
            const [emsRes, recRes] = await Promise.allSettled([
                fetchRequestRecords(apiClient.get.bind(apiClient), '/api/ems/requests', queryParams),
                recruitmentRoleSlug
                    ? fetchRequestRecords(apiClient.get.bind(apiClient), '/api/recruitment/admin/applications', { role: recruitmentRoleSlug })
                    : Promise.resolve([]),
            ]);

            if (emsRes.status === 'rejected' && (!recruitmentRoleSlug || recRes.status === 'rejected')) {
                const reason: any = emsRes.reason || (recRes.status === 'rejected' ? recRes.reason : null);
                throw new Error(reason?.message || `Failed to load ${roleTitle} requests`);
            }

            const emsList = emsRes.status === 'fulfilled' ? extractRequestRecords(emsRes.value) : [];
            const recList = recRes.status === 'fulfilled' ? extractRequestRecords(recRes.value) : [];

            const byEmailIdx = new Map<string, number>();
            const byIdIdx = new Map<string, number>();
            const rawList: any[] = [];
            for (const [source, items] of [['ems', emsList], ['recruitment', recList]] as const) {
              for (const item of items) {
                const sourcedItem = { ...item, __requestSource: source };
                const key = String(item?._id || item?.id || '').trim();
                const emailKey = String(item?.data?.email || item?.data?.officialEmail || item?.applicant?.email || item?.email || '').toLowerCase().trim();
                const existingIdx =
                    (key && byIdIdx.has(key) ? byIdIdx.get(key) : undefined) ??
                    (emailKey && byEmailIdx.has(emailKey) ? byEmailIdx.get(emailKey) : undefined);

                if (existingIdx !== undefined) {
                    const existing = rawList[existingIdx];
                    const mergedDocs = [
                        ...(Array.isArray(existing.documents) ? existing.documents : []),
                        ...(Array.isArray(existing.data?.documents) ? existing.data.documents : []),
                        ...(Array.isArray(item.documents) ? item.documents : []),
                        ...(Array.isArray(item.roleData?.documents) ? item.roleData.documents : []),
                        ...(Array.isArray(item.data?.documents) ? item.data.documents : []),
                    ];
                    if (mergedDocs.length > 0) {
                        existing.documents = mergedDocs;
                    }
                    if (item.roleData && typeof item.roleData === 'object') {
                        existing.roleData = { ...(existing.roleData || {}), ...item.roleData };
                    }
                    continue;
                }

                const nextIdx = rawList.length;
                if (key) byIdIdx.set(key, nextIdx);
                if (emailKey) byEmailIdx.set(emailKey, nextIdx);
                rawList.push(sourcedItem);
              }
            }

            const mapped: UnifiedRequestRow[] = rawList.map((item: any, idx: number) => {
                const appApplicant = item.applicant && typeof item.applicant === 'object' ? item.applicant : {};
                const appRoleData = item.roleData && typeof item.roleData === 'object' ? item.roleData : {};
                const rawData = item.data && typeof item.data === 'object' ? item.data : {};
                const d = { ...appRoleData, ...appApplicant, ...rawData };
                const docs = [
                    ...(Array.isArray(item.documents) ? item.documents : []),
                    ...(Array.isArray(rawData.documents) ? rawData.documents : []),
                    ...(Array.isArray(appRoleData.documents) ? appRoleData.documents : []),
                    ...(Array.isArray(appApplicant.documents) ? appApplicant.documents : []),
                    ...(Array.isArray(item.attachments) ? item.attachments : []),
                    ...(Array.isArray(rawData.attachments) ? rawData.attachments : []),
                ];
                const rawStatus = String(item.status || 'pending').toLowerCase();
                const status: UnifiedRequestRow['status'] =
                    rawStatus === 'approved' || rawStatus === 'active'
                        ? 'approved'
                        : rawStatus === 'rejected' || rawStatus === 'inactive'
                            ? 'rejected'
                            : 'pending';

                const aadhaarFront =
                    requestDocumentUrl(item, 'front') ||
                    resolveFileUrl(d.aadhaarFront || d.adharFront || d.adharFrontUrl || d.aadhaarFrontUrl || d.govtIdUrl || d.idProof) ||
                    pickDocumentUrl(docs, [/aadha?r.*front/i, /adharfront/i, /govtid/i]);
                const aadhaarBack =
                    requestDocumentUrl(item, 'back') ||
                    resolveFileUrl(d.aadhaarBack || d.adharBack || d.adharBackUrl || d.aadhaarBackUrl || d.addressProof || d.addressProofUrl) ||
                    pickDocumentUrl(docs, [/aadha?r.*back/i, /adharback/i, /addressproof/i]);
                const panCard =
                    requestDocumentUrl(item, 'pan') ||
                    resolveFileUrl(d.panCard || d.panCardUrl || d.panCopyUrl || d.pan) ||
                    pickDocumentUrl(docs, [/\bpan\b/i, /pan.?card/i, /pan.?copy/i]);
                const selfieWithIdCard =
                    requestDocumentUrl(item, 'selfie') ||
                    resolveFileUrl(d.selfieWithIdCard || d.selfieWithIdCardUrl || d.selfieWithId || d.selfieWithIdUrl || d.selfieUrl || d.managerPhotoUrl) ||
                    pickDocumentUrl(docs, [/selfie/i, /manager.?photo/i]);
                const resolvedPassword = String(
                    d.password ||
                    item.passwordBeforeApproval ||
                    item.generatedCredentials?.password ||
                    d.plainPassword ||
                    ''
                ).trim();
                const voiceAudioUrl =
                    resolveFileUrl(d.voiceAudioUrl || d.voiceSampleUrl || d.audioUrl || d.audio || d.voiceUrl || d.voice) ||
                    pickDocumentUrl(docs, [/voice/i, /audio/i]);
                const videoUrl =
                    resolveFileUrl(d.verificationVideoUrl || d.videoUrl || d.video) ||
                    pickDocumentUrl(docs, [/video/i]);
                const resumeUrl =
                    requestDocumentUrl(item, 'resume') ||
                    resolveFileUrl(d.resumePdfUrl || d.resumeUrl || d.resume || d.experienceProofUrl) ||
                    pickDocumentUrl(docs, [/resume/i, /cv/i, /experience/i]);
                const allDocuments = collectRequestDocuments({ ...item, documents: docs });

                const createdAt = item.createdAt || d.createdAt || '';
                const regDate = createdAt
                    ? new Date(createdAt).toLocaleString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                    })
                    : '—';

                const inviterObj =
                    (typeof item.submittedBy === 'object' && item.submittedBy) ||
                    (typeof item.referrer === 'object' && item.referrer) ||
                    (typeof d.invitedBy === 'object' && d.invitedBy) ||
                    (typeof d.referrer === 'object' && d.referrer) ||
                    (typeof item.referredBy === 'object' && item.referredBy) ||
                    null;
                const inviterNameStr = String(
                    item.inviterName ||
                    inviterObj?.name ||
                    inviterObj?.referrerName ||
                    inviterObj?.email ||
                    d.invitedByName ||
                    d.referrerName ||
                    item.referralOwner ||
                    (typeof d.invitedBy === 'string' && !['user', 'public', 'self'].includes(d.invitedBy.toLowerCase().trim()) ? d.invitedBy : '') ||
                    d.agencyName ||
                    ''
                ).trim();
                const inviterCodeStr = String(
                    item.inviterCode ||
                    inviterObj?.referralCode ||
                    inviterObj?.code ||
                    item.referralCode ||
                    d.referralCode ||
                    d.referrerCode ||
                    ''
                ).trim();
                const invitedBy = inviterNameStr
                    ? (inviterCodeStr && !inviterNameStr.includes(inviterCodeStr) ? `${inviterNameStr} (${inviterCodeStr})` : inviterNameStr)
                    : (inviterCodeStr || 'Direct / Organic');

                const resolvedEmail = String(d.email || d.officialEmail || d.emailId || appApplicant.email || item.email || '—');
                const resolvedMobile = String(d.mobile || d.phoneNumber || d.phone || d.whatsappNumber || d.mobileNo || appApplicant.phone || '—');
                const resolvedGender = String(d.gender || appApplicant.gender || '—');
                const resolvedCountry = typeof d.country === 'object' ? String(d.country?.name || 'India') : String(d.country || 'India');

                const resolvedYaroId = String(
                    d.yaroId ||
                    d.userId ||
                    d.meethiLiveId ||
                    (!/^APP-/i.test(String(d.meethiChatId || '')) ? d.meethiChatId : '') ||
                    (!/^APP-/i.test(String(d.mithiChatId || '')) ? d.mithiChatId : '') ||
                    item.generatedUserId ||
                    d.meethiId ||
                    '—'
                ).trim() || '—';

                const extraFormFields = extractAllSubmittedFormFields([
                    appRoleData,
                    appApplicant,
                    rawData,
                    {
                        yaroId: resolvedYaroId !== '—' ? resolvedYaroId : '',
                        referralCode: item.referralCode || d.referralCode || '',
                        applicationId: item.applicationId || d.applicationId || '',
                    },
                ]);

                return {
                    id: String(item._id || item.id || idx),
                    srNo: idx + 1,
                    invitedBy,
                    name: String(d.name || d.fullName || d.managerName || d.ownerName || d.businessName || 'Applicant'),
                    agencyName: d.agencyName || d.businessName || '',
                    profilePhoto: resolveFileUrl(d.agencyLogo || d.profilePhoto || d.managerPhotoUrl || d.avatar || d.image || ''),
                    meethiChatId: resolvedYaroId,
                    username: String(d.userName || d.username || (resolvedEmail && resolvedEmail !== '—' ? resolvedEmail.split('@')[0] : '—')),
                    gender: resolvedGender,
                    age: d.age ?? '—',
                    email: resolvedEmail,
                    mobile: resolvedMobile,
                    country: resolvedCountry,
                    state: String(d.state || '—'),
                    district: String(d.district || d.city || '—'),
                    city: String(d.city || '—'),
                    fullAddress: String(d.address || d.businessAddress || d.fullAddress || '—'),
                    registrationDate: regDate,
                    rawCreatedAt: createdAt,
                    aadhaarFront,
                    aadhaarBack,
                    panCard,
                    selfieWithIdCard,
                    password: resolvedPassword,
                    voiceAudioUrl,
                    videoUrl,
                    resumeUrl,
                    allDocuments,
                    extraFormFields,
                    roleCode: String(d.applicationId || item.applicationId || d.referralCode || d.agencyCode || ''),
                    status,
                    rawItem: item,
                };
            });

            setRequests(mapped);
        } catch (err: any) {
            toast.error(err?.message || `Failed to load ${roleTitle} requests`);
            setRequests([]);
        } finally {
            setLoading(false);
            setIsRefreshing(false);
        }
    }, [requestType, roleTitle, extraQueryParams, recruitmentRoleSlug]);

    useEffect(() => {
        fetchRequests();
    }, [fetchRequests]);

    // Dynamic filter options from actual data
    const uniqueCountries = useMemo(() => [...new Set(requests.map((r) => r.country).filter((v) => v && v !== '—'))], [requests]);
    const uniqueStates = useMemo(() => [...new Set(requests.map((r) => r.state).filter((v) => v && v !== '—'))], [requests]);
    const uniqueDistricts = useMemo(() => [...new Set(requests.map((r) => r.district).filter((v) => v && v !== '—'))], [requests]);

    const filteredRequests = useMemo(() => {
        const q = search.trim().toLowerCase();
        const now = Date.now();
        return requests
            .filter((r) => {
                if (q) {
                    const hay = `${r.name} ${r.agencyName || ''} ${r.email} ${r.mobile} ${r.meethiChatId} ${r.username} ${r.invitedBy} ${r.state} ${r.district}`.toLowerCase();
                    if (!hay.includes(q)) return false;
                }
                if (statusFilter !== 'all' && r.status !== statusFilter) return false;
                if (genderFilter !== 'all' && r.gender.toLowerCase() !== genderFilter.toLowerCase()) return false;
                if (countryFilter !== 'all' && r.country.toLowerCase() !== countryFilter.toLowerCase()) return false;
                if (stateFilter !== 'all' && r.state.toLowerCase() !== stateFilter.toLowerCase()) return false;
                if (districtFilter !== 'all' && r.district.toLowerCase() !== districtFilter.toLowerCase()) return false;
                if (dateFilter !== 'all' && r.rawCreatedAt) {
                    const diffDays = (now - new Date(r.rawCreatedAt).getTime()) / (1000 * 60 * 60 * 24);
                    if (dateFilter === 'today' && diffDays > 1) return false;
                    if (dateFilter === '7d' && diffDays > 7) return false;
                    if (dateFilter === '30d' && diffDays > 30) return false;
                }
                return true;
            })
            .sort((a, b) => {
                const av = a[sortColumn] ?? '';
                const bv = b[sortColumn] ?? '';
                const cmp = typeof av === 'number' && typeof bv === 'number'
                    ? av - bv
                    : String(av).localeCompare(String(bv));
                return sortDirection === 'asc' ? cmp : -cmp;
            });
    }, [requests, search, statusFilter, genderFilter, countryFilter, stateFilter, districtFilter, dateFilter, sortColumn, sortDirection]);

    const totalPages = Math.max(1, Math.ceil(filteredRequests.length / pageSize));
    const paginated = filteredRequests.slice((page - 1) * pageSize, page * pageSize);

    const kpis = useMemo(() => ({
        total: requests.length,
        pending: requests.filter((r) => r.status === 'pending').length,
        approved: requests.filter((r) => r.status === 'approved' || r.status === 'active').length,
        rejected: requests.filter((r) => r.status === 'rejected').length,
    }), [requests]);

    const handleSort = (col: keyof UnifiedRequestRow) => {
        if (sortColumn === col) {
            setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'));
        } else {
            setSortColumn(col);
            setSortDirection('asc');
        }
    };

    const handleApproveOrReject = async (row: UnifiedRequestRow, approve: boolean) => {
        setActionLoadingId(row.id);
        try {
            const payload = approve
                ? { comments: `Approved by ${currentUser?.name || 'Admin'}` }
                : { reason: `Rejected by ${currentUser?.name || 'Admin'}`, comments: 'Application rejected' };
            const res = row.rawItem?.__requestSource === 'recruitment'
                ? await apiClient.patch(`/api/recruitment/admin/applications/${encodeURIComponent(row.id)}/status`, {
                    status: approve ? 'approved' : 'rejected',
                    note: approve ? payload.comments : payload.reason,
                  })
                : await apiClient.post(`/api/ems/requests/${encodeURIComponent(row.id)}/${approve ? 'approve' : 'reject'}`, payload);
            if (res?.success || res?.data) {
                toast.success(approve ? `${roleTitle} approved!` : `${roleTitle} rejected.`);
                const credData = res?.data?.generatedCredentials || res?.data?.credentials || res?.data?.account || null;
                if (approve && credData) {
                    const built: ApprovalCredentials = {
                        email: credData.email || row.email,
                        password: credData.password || credData.tempPassword || '',
                        specialCode: credData.referralCode || credData.specialCode || credData.employeeCode || '',
                    };
                    setApprovalDialog({
                        credentials: redactApprovalCredentials(built, canViewSecrets),
                        applicantName: row.name,
                    });
                }
                setSelectedReq(null);
                fetchRequests(true);
            } else {
                toast.error(res?.message || 'Action failed');
            }
        } catch (err: any) {
            toast.error(err?.message || 'Error processing request');
        } finally {
            setActionLoadingId(null);
        }
    };

    const handleExportCSV = () => {
        const headers = ['SR', 'Invited By', 'Name', 'Yaro ID', 'User Name', 'Gender', 'Age', 'Email', 'Mobile', 'Country', 'State', 'District', 'Reg Date', 'Status', 'All Submitted Form Fields'];
        const rows = filteredRequests.map((r, i) => [
            i + 1,
            r.invitedBy,
            r.name,
            r.meethiChatId,
            r.username,
            r.gender,
            r.age,
            r.email,
            r.mobile,
            r.country,
            r.state,
            r.district,
            r.registrationDate,
            r.status,
            r.extraFormFields.map((f) => `${f.label}: ${f.value}`).join(' | '),
        ]);
        const csv = [headers, ...rows].map((row) => row.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${roleKey}-requests-${Date.now()}.csv`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success('CSV exported!');
    };

    const renderDocThumb = (url: string, label: string) => {
        if (!url) return <span className="text-[11px] text-slate-500">—</span>;
        const safeUrl = sanitizeDocumentUrl(url);
        const docKind = documentFileType(safeUrl, label).kind;
        if (docKind === 'pdf' || docKind === 'file') {
            return (
                <a
                    href={safeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[11px] font-semibold hover:bg-indigo-500/30"
                    title={`Open ${label}`}
                >
                    <FileText className="w-3 h-3" /> {docKind === 'pdf' ? 'PDF' : 'Doc'}
                </a>
            );
        }
        return (
            <button
                type="button"
                onClick={() => setLightbox({ open: true, url: safeUrl, title: label, zoom: 1, rotate: 0 })}
                className="group relative inline-block w-14 h-10 rounded-lg overflow-hidden border border-slate-700 bg-slate-900 hover:border-blue-500 transition-all"
                title={`View ${label}`}
            >
                <img src={safeUrl} alt={label} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
            </button>
        );
    };

    return (
        <div className="space-y-6 pb-10">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className={`text-2xl md:text-3xl font-extrabold tracking-tight bg-gradient-to-r ${accentGradient} bg-clip-text text-transparent flex items-center gap-2.5`}>
                        <Shield className="h-7 w-7 text-indigo-400 shrink-0" />
                        {roleTitle} Requests
                    </h2>
                    <p className="text-slate-400 text-xs md:text-sm mt-1">
                        Complete applicant verification queue with all Host Request fields (ID, Location, Aadhaar Front/Back, Selfie/PAN &amp; Media).
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {createHref ? (
                        <Link
                            href={createHref}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md"
                        >
                            <Plus className="w-4 h-4" />
                            {createLabel || `New ${roleTitle}`}
                        </Link>
                    ) : null}
                    <button
                        type="button"
                        onClick={handleExportCSV}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-semibold"
                    >
                        <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                        Export CSV
                    </button>
                    <button
                        type="button"
                        onClick={() => fetchRequests(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-semibold"
                    >
                        <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                        Refresh
                    </button>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                    { label: 'Total Requests', value: kpis.total, color: 'text-white', border: 'border-slate-800' },
                    { label: 'Pending Review', value: kpis.pending, color: 'text-amber-400', border: 'border-amber-500/30' },
                    { label: 'Approved / Active', value: kpis.approved, color: 'text-emerald-400', border: 'border-emerald-500/30' },
                    { label: 'Rejected', value: kpis.rejected, color: 'text-rose-400', border: 'border-rose-500/30' },
                ].map((card) => (
                    <div key={card.label} className={`rounded-2xl bg-slate-900/80 border ${card.border} p-4`}>
                        <p className="text-xs text-slate-400 font-medium">{card.label}</p>
                        <p className={`text-2xl font-black mt-1 ${card.color}`}>{card.value}</p>
                    </div>
                ))}
            </div>

            {/* Search & Multi-Filter Bar (Identical to Host Request Page) */}
            <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 space-y-3">
                <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                            placeholder="Search by Name, Yaro ID, Email, Mobile, Inviter, State or District..."
                            className="w-full pl-10 pr-8 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                        />
                        {search ? (
                            <button type="button" onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                                <X className="w-4 h-4" />
                            </button>
                        ) : null}
                    </div>
                    <button
                        type="button"
                        onClick={() => setFiltersExpanded((v) => !v)}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-slate-200 text-xs font-semibold hover:bg-slate-800"
                    >
                        <Filter className="w-4 h-4 text-indigo-400" />
                        Filters
                        {filtersExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                    {(search || statusFilter !== 'all' || genderFilter !== 'all' || countryFilter !== 'all' || stateFilter !== 'all' || districtFilter !== 'all' || dateFilter !== 'all') ? (
                        <button
                            type="button"
                            onClick={() => {
                                setSearch('');
                                setStatusFilter('all');
                                setGenderFilter('all');
                                setCountryFilter('all');
                                setStateFilter('all');
                                setDistrictFilter('all');
                                setDateFilter('all');
                                setPage(1);
                            }}
                            className="px-3 py-2 rounded-xl border border-rose-500/40 text-rose-400 text-xs font-semibold hover:bg-rose-500/10"
                        >
                            Reset All
                        </button>
                    ) : null}
                </div>

                {filtersExpanded ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-3 border-t border-slate-800">
                        <div>
                            <label className="block text-[11px] text-slate-400 mb-1">Status</label>
                            <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200">
                                <option value="all">All Statuses</option>
                                <option value="pending">Pending</option>
                                <option value="approved">Approved</option>
                                <option value="rejected">Rejected</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-[11px] text-slate-400 mb-1">Gender</label>
                            <select value={genderFilter} onChange={(e) => { setGenderFilter(e.target.value); setPage(1); }} className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200">
                                <option value="all">All Genders</option>
                                <option value="female">Female</option>
                                <option value="male">Male</option>
                                <option value="other">Other</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-[11px] text-slate-400 mb-1">Country</label>
                            <select value={countryFilter} onChange={(e) => { setCountryFilter(e.target.value); setPage(1); }} className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200">
                                <option value="all">All Countries</option>
                                {uniqueCountries.map((c) => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-[11px] text-slate-400 mb-1">State</label>
                            <select value={stateFilter} onChange={(e) => { setStateFilter(e.target.value); setPage(1); }} className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200">
                                <option value="all">All States</option>
                                {uniqueStates.map((s) => <option key={s} value={s}>{s}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-[11px] text-slate-400 mb-1">District</label>
                            <select value={districtFilter} onChange={(e) => { setDistrictFilter(e.target.value); setPage(1); }} className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200">
                                <option value="all">All Districts</option>
                                {uniqueDistricts.map((d) => <option key={d} value={d}>{d}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-[11px] text-slate-400 mb-1">Reg Date</label>
                            <select value={dateFilter} onChange={(e) => { setDateFilter(e.target.value); setPage(1); }} className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200">
                                <option value="all">All Time</option>
                                <option value="today">Today</option>
                                <option value="7d">Last 7 Days</option>
                                <option value="30d">Last 30 Days</option>
                            </select>
                        </div>
                    </div>
                ) : null}
            </div>

            {/* 19-Column Enterprise Table (100% Parity with Host Request Page) */}
            <div className="rounded-2xl bg-slate-900/80 border border-slate-800 overflow-hidden">
                <div className="max-h-[50vh] overflow-auto overscroll-contain">
                    <table className="w-full text-left text-xs">
                        <thead className="bg-slate-950/90 text-slate-400 uppercase tracking-wider text-[11px] border-b border-slate-800">
                            <tr>
                                <th className="p-3.5 text-center whitespace-nowrap">
                                    <button type="button" onClick={() => handleSort('srNo')} className="inline-flex items-center gap-1 hover:text-white">
                                        SR <ArrowUpDown className="w-3 h-3" />
                                    </button>
                                </th>
                                <th className="p-3.5 whitespace-nowrap">Invited By</th>
                                <th className="p-3.5 whitespace-nowrap">
                                    <button type="button" onClick={() => handleSort('name')} className="inline-flex items-center gap-1 hover:text-white">
                                        Name <ArrowUpDown className="w-3 h-3" />
                                    </button>
                                </th>
                                <th className="p-3.5 whitespace-nowrap">Yaro / Meethi ID</th>
                                <th className="p-3.5 whitespace-nowrap">User Name</th>
                                <th className="p-3.5 whitespace-nowrap">Gender</th>
                                <th className="p-3.5 text-center whitespace-nowrap">
                                    <button type="button" onClick={() => handleSort('age')} className="inline-flex items-center gap-1 hover:text-white">
                                        Age <ArrowUpDown className="w-3 h-3" />
                                    </button>
                                </th>
                                <th className="p-3.5 whitespace-nowrap">Email</th>
                                <th className="p-3.5 whitespace-nowrap">Mobile Number</th>
                                <th className="p-3.5 whitespace-nowrap">Country</th>
                                <th className="p-3.5 whitespace-nowrap">State</th>
                                <th className="p-3.5 whitespace-nowrap">District</th>
                                <th className="p-3.5 whitespace-nowrap">
                                    <button type="button" onClick={() => handleSort('registrationDate')} className="inline-flex items-center gap-1 hover:text-white">
                                        Reg Date &amp; Time <ArrowUpDown className="w-3 h-3" />
                                    </button>
                                </th>
                                <th className="p-3.5 text-center whitespace-nowrap">Aadhaar Front</th>
                                <th className="p-3.5 text-center whitespace-nowrap">Aadhaar Back</th>
                                <th className="p-3.5 text-center whitespace-nowrap">PAN Card</th>
                                <th className="p-3.5 text-center whitespace-nowrap">Selfie with ID</th>
                                <th className="p-3.5 whitespace-nowrap">Password</th>
                                <th className="p-3.5 text-center whitespace-nowrap">Voice / Video / Docs</th>
                                <th className="p-3.5 whitespace-nowrap">Form Fields</th>
                                <th className="p-3.5 text-center whitespace-nowrap">Action</th>
                                <th className="p-3.5 text-center whitespace-nowrap">
                                    <button type="button" onClick={() => handleSort('status')} className="inline-flex items-center gap-1 hover:text-white">
                                        Status <ArrowUpDown className="w-3 h-3" />
                                    </button>
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70 text-slate-200">
                            {loading ? (
                                Array.from({ length: 5 }).map((_, i) => (
                                    <tr key={i} className="animate-pulse">
                                        {Array.from({ length: 22 }).map((__, c) => (
                                            <td key={c} className="p-3.5"><div className="h-4 w-16 bg-slate-800 rounded" /></td>
                                        ))}
                                    </tr>
                                ))
                            ) : paginated.length === 0 ? (
                                <tr>
                                    <td colSpan={22} className="p-12 text-center text-slate-400">
                                        No {roleTitle} applications found matching your filters.
                                    </td>
                                </tr>
                            ) : (
                                paginated.map((req, idx) => (
                                    <tr key={req.id} className="hover:bg-slate-800/40 transition-colors">
                                        <td className="p-3.5 text-center font-mono text-slate-400">#{(page - 1) * pageSize + idx + 1}</td>
                                        <td className="p-3.5 whitespace-nowrap text-slate-300">{req.invitedBy}</td>
                                        <td className="p-3.5 whitespace-nowrap">
                                            <div className="flex items-center gap-2">
                                                {req.profilePhoto ? (
                                                    <img src={req.profilePhoto} alt="" className="w-8 h-8 rounded-full object-cover border border-slate-700" />
                                                ) : (
                                                    <div className="w-8 h-8 rounded-full bg-indigo-600 text-white font-bold text-xs flex items-center justify-center">
                                                        {req.name.slice(0, 2).toUpperCase()}
                                                    </div>
                                                )}
                                                <div>
                                                    <p className="font-bold text-white">{req.name}</p>
                                                    {req.agencyName && req.agencyName !== req.name ? (
                                                        <p className="text-[10px] text-indigo-300">{req.agencyName}</p>
                                                    ) : null}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="p-3.5 whitespace-nowrap font-mono text-cyan-300">
                                            <div className="inline-flex items-center gap-1">
                                                {req.meethiChatId}
                                                {req.meethiChatId !== '—' ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => { navigator.clipboard.writeText(req.meethiChatId); toast.success('ID copied'); }}
                                                        className="text-slate-500 hover:text-white"
                                                    >
                                                        <Copy className="w-3 h-3" />
                                                    </button>
                                                ) : null}
                                            </div>
                                        </td>
                                        <td className="p-3.5 whitespace-nowrap text-slate-300">{req.username}</td>
                                        <td className="p-3.5 whitespace-nowrap capitalize">{req.gender}</td>
                                        <td className="p-3.5 text-center">{req.age}</td>
                                        <td className="p-3.5 whitespace-nowrap text-slate-300">{req.email}</td>
                                        <td className="p-3.5 whitespace-nowrap font-mono text-slate-200">{req.mobile}</td>
                                        <td className="p-3.5 whitespace-nowrap">{req.country}</td>
                                        <td className="p-3.5 whitespace-nowrap">{req.state}</td>
                                        <td className="p-3.5 whitespace-nowrap">{req.district}</td>
                                        <td className="p-3.5 whitespace-nowrap text-slate-400">{req.registrationDate}</td>
                                        <td className="p-3.5 text-center">{renderDocThumb(req.aadhaarFront, 'Aadhaar Front')}</td>
                                        <td className="p-3.5 text-center">{renderDocThumb(req.aadhaarBack, 'Aadhaar Back')}</td>
                                        <td className="p-3.5 text-center">{renderDocThumb(req.panCard, 'PAN Card')}</td>
                                        <td className="p-3.5 text-center">{renderDocThumb(req.selfieWithIdCard, 'Selfie with ID Card')}</td>
                                        <td className="p-3.5 whitespace-nowrap">
                                            {req.password ? (
                                                <div className="inline-flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-lg px-2 py-1">
                                                    <span className="font-mono text-[11px] text-emerald-300">
                                                        {showPasswords[req.id] ? req.password : '••••••••'}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => togglePasswordVisibility(req.id)}
                                                        className="text-slate-400 hover:text-white"
                                                        title={showPasswords[req.id] ? 'Hide Password' : 'Show Password'}
                                                    >
                                                        {showPasswords[req.id] ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => { navigator.clipboard.writeText(req.password || ''); toast.success('Password copied'); }}
                                                        className="text-cyan-400 hover:text-cyan-300"
                                                        title="Copy Password"
                                                    >
                                                        <Copy className="w-3 h-3" />
                                                    </button>
                                                </div>
                                            ) : (
                                                <span className="text-slate-500 text-[11px]">—</span>
                                            )}
                                        </td>
                                        <td className="p-3.5 text-center whitespace-nowrap">
                                            <div className="inline-flex items-center gap-1.5">
                                                {req.voiceAudioUrl ? <InlineAudioPlayer url={req.voiceAudioUrl} /> : null}
                                                {req.videoUrl ? (
                                                    <a href={req.videoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-pink-500/20 text-pink-300 border border-pink-500/30 text-[11px] font-semibold">
                                                        <Video className="w-3 h-3" /> Video
                                                    </a>
                                                ) : null}
                                                {req.resumeUrl ? (
                                                    <a href={req.resumeUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[11px] font-semibold">
                                                        <FileText className="w-3 h-3" /> Resume
                                                    </a>
                                                ) : null}
                                                {req.allDocuments.length > 0 ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedReq(req)}
                                                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 text-[11px] font-semibold hover:bg-cyan-500/25"
                                                        title="View All Uploaded Documents"
                                                    >
                                                        {req.allDocuments.length} Docs
                                                    </button>
                                                ) : null}
                                                {!req.voiceAudioUrl && !req.videoUrl && !req.resumeUrl && req.allDocuments.length === 0 ? (
                                                    <span className="text-[11px] text-slate-500 inline-flex items-center gap-1"><Mic className="w-3 h-3" /> None</span>
                                                ) : null}
                                            </div>
                                        </td>
                                        <td className="p-3.5 whitespace-nowrap">
                                            <button
                                                type="button"
                                                onClick={() => setSelectedReq(req)}
                                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800/90 hover:bg-indigo-600/80 text-cyan-300 border border-slate-700 text-[11px] font-semibold transition-colors"
                                                title="View All Form Fields"
                                            >
                                                <span>{req.extraFormFields.length} Fields</span>
                                            </button>
                                        </td>
                                        <td className="p-3.5 text-center whitespace-nowrap">
                                            <div className="inline-flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedReq(req)}
                                                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-indigo-600 text-slate-200 transition-colors"
                                                    title="View Full Application"
                                                >
                                                    <Eye className="w-3.5 h-3.5" />
                                                </button>
                                                {req.status === 'pending' ? (
                                                    <>
                                                        <button
                                                            type="button"
                                                            disabled={actionLoadingId === req.id}
                                                            onClick={() => handleApproveOrReject(req, true)}
                                                            className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
                                                            title="Approve"
                                                        >
                                                            <CheckCircle2 className="w-3.5 h-3.5" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            disabled={actionLoadingId === req.id}
                                                            onClick={() => handleApproveOrReject(req, false)}
                                                            className="p-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white transition-colors"
                                                            title="Reject"
                                                        >
                                                            <XCircle className="w-3.5 h-3.5" />
                                                        </button>
                                                    </>
                                                ) : null}
                                                {canPromoteOrTransfer ? (
                                                    <>
                                                        <button
                                                            type="button"
                                                            onClick={() => openPromoteTransfer(req, 'role')}
                                                            className="p-1.5 rounded-lg bg-amber-600/80 hover:bg-amber-500 text-white transition-colors"
                                                            title="Promote / Downgrade Role"
                                                        >
                                                            <ArrowUpDown className="w-3.5 h-3.5" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => openPromoteTransfer(req, 'transfer')}
                                                            className="p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition-colors"
                                                            title="Transfer Under Higher Role"
                                                        >
                                                            <ArrowRightLeft className="w-3.5 h-3.5" />
                                                        </button>
                                                    </>
                                                ) : null}
                                                <DeleteRequestButton
                                                    requestId={req.id}
                                                    applicantName={req.name}
                                                    onDeleted={() => fetchRequests(true)}
                                                />
                                            </div>
                                        </td>
                                        <td className="p-3.5 text-center whitespace-nowrap">
                                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                                                req.status === 'approved' || req.status === 'active'
                                                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                                    : req.status === 'rejected'
                                                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                                                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                            }`}>
                                                {req.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                <div className="flex items-center justify-between px-4 py-3 border-t border-slate-800 text-xs text-slate-400">
                    <div>
                        Showing {filteredRequests.length === 0 ? 0 : (page - 1) * pageSize + 1} – {Math.min(page * pageSize, filteredRequests.length)} of {filteredRequests.length}
                    </div>
                    <div className="flex items-center gap-2">
                        <select
                            value={pageSize}
                            onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
                            className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-slate-200"
                        >
                            {[10, 25, 50].map((n) => <option key={n} value={n}>{n} / page</option>)}
                        </select>
                        <button
                            type="button"
                            disabled={page <= 1}
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                            className="p-1.5 rounded-lg border border-slate-800 disabled:opacity-40 hover:bg-slate-800"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <span className="font-mono text-slate-200">{page} / {totalPages}</span>
                        <button
                            type="button"
                            disabled={page >= totalPages}
                            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                            className="p-1.5 rounded-lg border border-slate-800 disabled:opacity-40 hover:bg-slate-800"
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Full Applicant Details Modal */}
            {selectedReq ? (
                <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
                    <div className="w-full max-w-2xl max-h-[50vh] overflow-y-auto overscroll-contain rounded-2xl bg-slate-900 border border-slate-700 p-6 space-y-5">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                            <div>
                                <h3 className="text-lg font-bold text-white">{selectedReq.name}</h3>
                                <p className="text-xs text-slate-400">{roleTitle} Application • Invited By: {selectedReq.invitedBy}</p>
                            </div>
                            <button type="button" onClick={() => setSelectedReq(null)} className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                            {[
                                ['Invited By', selectedReq.invitedBy],
                                ['Applicant Name', selectedReq.name],
                                ['Gender / Age', `${selectedReq.gender} / ${selectedReq.age}`],
                                ['Mobile / WhatsApp', selectedReq.mobile],
                                ['Email', selectedReq.email],
                                ['Yaro / Meethi ID', selectedReq.meethiChatId],
                                ['Username', selectedReq.username],
                                ['Country', selectedReq.country],
                                ['State', selectedReq.state],
                                ['District', selectedReq.district],
                                ['Reg Date', selectedReq.registrationDate],
                            ].map(([k, v]) => (
                                <div key={String(k)} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                                    <p className="text-[10px] text-slate-500 uppercase">{k}</p>
                                    <p className="text-slate-100 font-semibold mt-0.5 break-all">{String(v)}</p>
                                </div>
                            ))}
                        </div>

                        {selectedReq.fullAddress && selectedReq.fullAddress !== '—' ? (
                            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                                <p className="text-[10px] text-slate-500 uppercase">Full Address</p>
                                <p className="text-slate-200 mt-1">{selectedReq.fullAddress}</p>
                            </div>
                        ) : null}

                        {selectedReq.extraFormFields && selectedReq.extraFormFields.length > 0 ? (
                            <div className="space-y-2">
                                <p className="text-xs font-bold text-cyan-300 uppercase tracking-wider">
                                    All Submitted Form Fields ({selectedReq.extraFormFields.length})
                                </p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                                    {selectedReq.extraFormFields.map((field) => (
                                        <div key={`${field.key}-${field.label}`} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                                            <p className="text-[10px] text-slate-500 uppercase">{field.label}</p>
                                            <p className="text-slate-100 font-semibold mt-0.5 break-words">{field.value}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : null}

                        {selectedReq.password ? (
                            <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-500/30 flex items-center justify-between text-xs">
                                <div className="flex items-center gap-2">
                                    <Key className="w-4 h-4 text-emerald-400" />
                                    <div>
                                        <p className="text-[10px] text-emerald-300 uppercase font-semibold">Login Password</p>
                                        <p className="font-mono font-bold text-white text-sm">
                                            {showPasswords[selectedReq.id] ? selectedReq.password : '••••••••••••'}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button type="button" onClick={() => togglePasswordVisibility(selectedReq.id)} className="p-1.5 rounded-lg bg-slate-900 text-slate-300 hover:text-white">
                                        {showPasswords[selectedReq.id] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                    <button type="button" onClick={() => { navigator.clipboard.writeText(selectedReq.password || ''); toast.success('Password copied'); }} className="p-1.5 rounded-lg bg-slate-900 text-cyan-400 hover:text-cyan-300">
                                        <Copy className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        ) : null}

                        <div className="space-y-2">
                            <p className="text-xs font-bold text-slate-300">Submitted KYC &amp; Identity Documents</p>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                {[
                                    ['Aadhaar Front', selectedReq.aadhaarFront],
                                    ['Aadhaar Back', selectedReq.aadhaarBack],
                                    ['PAN Card', selectedReq.panCard],
                                    ['Selfie with ID', selectedReq.selfieWithIdCard],
                                ].map(([lbl, u]) => (
                                    <div key={String(lbl)} className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-center">
                                        <p className="text-[10px] text-slate-400 mb-1.5">{lbl}</p>
                                        {u ? (
                                            documentFileType(String(u), String(lbl)).kind === 'image' ? (
                                                <img
                                                    src={sanitizeDocumentUrl(String(u))}
                                                    alt={String(lbl)}
                                                    onClick={() => setLightbox({ open: true, url: sanitizeDocumentUrl(String(u)), title: String(lbl), zoom: 1, rotate: 0 })}
                                                    className="w-full h-24 object-cover rounded-lg cursor-pointer hover:opacity-90"
                                                />
                                            ) : (
                                                <a
                                                    href={sanitizeDocumentUrl(String(u))}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="h-24 flex flex-col items-center justify-center gap-1 rounded-lg bg-slate-900 border border-slate-700 text-cyan-300 text-xs font-semibold hover:bg-slate-800"
                                                >
                                                    <FileText className="w-5 h-5" />
                                                    Open Document
                                                </a>
                                            )
                                        ) : (
                                            <div className="h-24 flex items-center justify-center text-slate-600 text-xs">Not Uploaded</div>
                                        )}
                                    </div>
                                ))}
                            </div>

                            {selectedReq.allDocuments && selectedReq.allDocuments.length > 0 ? (
                                <div className="pt-3 border-t border-slate-800 space-y-2">
                                    <p className="text-xs font-bold text-cyan-300">
                                        All Uploaded Documents ({selectedReq.allDocuments.length})
                                    </p>
                                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                                        {selectedReq.allDocuments.map((doc, idx) => {
                                            const kind = documentFileType(doc.url, doc.label).kind;
                                            return (
                                                <div key={`${doc.url}-${idx}`} className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-center space-y-1.5">
                                                    <p className="text-[10px] text-slate-300 font-semibold truncate" title={doc.label}>{doc.label}</p>
                                                    {kind === 'image' ? (
                                                        <img
                                                            src={doc.url}
                                                            alt={doc.label}
                                                            onClick={() => setLightbox({ open: true, url: doc.url, title: doc.label, zoom: 1, rotate: 0 })}
                                                            className="w-full h-20 object-cover rounded-lg cursor-pointer hover:opacity-90"
                                                        />
                                                    ) : (
                                                        <a
                                                            href={doc.url}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="h-20 flex flex-col items-center justify-center gap-1 rounded-lg bg-slate-900 border border-slate-700 text-cyan-300 text-[11px] font-semibold hover:bg-slate-800"
                                                        >
                                                            <FileText className="w-4 h-4" />
                                                            Open {kind === 'pdf' ? 'PDF' : 'File'}
                                                        </a>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            ) : null}
                        </div>

                        <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-800">
                            {canPromoteOrTransfer ? (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => openPromoteTransfer(selectedReq, 'role')}
                                        className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
                                    >
                                        <ArrowUpDown className="w-3.5 h-3.5" />
                                        Promote / Downgrade
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => openPromoteTransfer(selectedReq, 'transfer')}
                                        className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
                                    >
                                        <ArrowRightLeft className="w-3.5 h-3.5" />
                                        Transfer Under Higher Role
                                    </button>
                                </>
                            ) : null}
                            {selectedReq.status === 'pending' ? (
                                <>
                                    <button
                                        type="button"
                                        disabled={actionLoadingId === selectedReq.id}
                                        onClick={() => handleApproveOrReject(selectedReq, false)}
                                        className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold"
                                    >
                                        Reject Application
                                    </button>
                                    <button
                                        type="button"
                                        disabled={actionLoadingId === selectedReq.id}
                                        onClick={() => handleApproveOrReject(selectedReq, true)}
                                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                                    >
                                        Approve &amp; Activate
                                    </button>
                                </>
                            ) : null}
                        </div>
                    </div>
                </div>
            ) : null}

            {/* Document Lightbox (Zoom & Rotate) */}
            {lightbox.open ? (
                <div className="fixed inset-0 z-[60] bg-black/85 flex flex-col items-center justify-center p-4" onClick={() => setLightbox((l) => ({ ...l, open: false }))}>
                    <div className="flex items-center gap-2 mb-3" onClick={(e) => e.stopPropagation()}>
                        <span className="text-white font-bold text-sm mr-2">{lightbox.title}</span>
                        <button type="button" onClick={() => setLightbox((l) => ({ ...l, zoom: Math.min(3, l.zoom + 0.25) }))} className="p-2 rounded-lg bg-slate-800 text-white"><ZoomIn className="w-4 h-4" /></button>
                        <button type="button" onClick={() => setLightbox((l) => ({ ...l, zoom: Math.max(0.5, l.zoom - 0.25) }))} className="p-2 rounded-lg bg-slate-800 text-white"><ZoomOut className="w-4 h-4" /></button>
                        <button type="button" onClick={() => setLightbox((l) => ({ ...l, rotate: (l.rotate + 90) % 360 }))} className="p-2 rounded-lg bg-slate-800 text-white"><RotateCw className="w-4 h-4" /></button>
                        <a href={lightbox.url} target="_blank" rel="noreferrer" className="p-2 rounded-lg bg-slate-800 text-white"><Download className="w-4 h-4" /></a>
                        <button type="button" onClick={() => setLightbox((l) => ({ ...l, open: false }))} className="p-2 rounded-lg bg-rose-600 text-white"><X className="w-4 h-4" /></button>
                    </div>
                    <img
                        src={lightbox.url}
                        alt={lightbox.title}
                        onClick={(e) => e.stopPropagation()}
                        style={{ transform: `scale(${lightbox.zoom}) rotate(${lightbox.rotate}deg)` }}
                        className="max-h-[75vh] max-w-[90vw] object-contain rounded-xl transition-transform"
                    />
                </div>
            ) : null}

            {/* Approval Credentials Dialog */}
            <ApprovalSuccessDialog
                isOpen={Boolean(approvalDialog.credentials)}
                onClose={() => setApprovalDialog({ credentials: null, applicantName: '' })}
                credentials={approvalDialog.credentials}
                roleName={roleTitle}
                applicantName={approvalDialog.applicantName}
            />

            <PromoteTransferModal
                isOpen={promoteTransferState.open}
                initialMode={promoteTransferState.mode}
                target={promoteTransferState.target}
                onClose={() => setPromoteTransferState({ open: false, mode: 'role', target: null })}
                onCompleted={() => {
                    fetchRequests(true);
                    setSelectedReq(null);
                }}
            />
        </div>
    );
}
