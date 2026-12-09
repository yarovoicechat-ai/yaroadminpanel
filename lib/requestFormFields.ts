export interface FormFieldDisplayItem {
    key: string;
    label: string;
    value: string;
}

const CUSTOM_FIELD_LABELS: Record<string, string> = {
    yaroId: 'Yaro User ID',
    userId: 'Yaro User ID',
    meethiChatId: 'Yaro / Meethi ID',
    mithiChatId: 'Yaro / Meethi ID',
    meethiLiveId: 'Yaro Live ID',
    yaroAccountName: 'Verified Yaro Account',
    applicationId: 'Application ID',
    agencyName: 'Agency Name',
    businessName: 'Business Name',
    managerName: 'Manager Name',
    expectedHostCount: 'Expected Host Count',
    targetMonthlyHours: 'Target Monthly Hours',
    payoutUpiOrBank: 'Payout UPI / Bank Details',
    commissionRate: 'Commission Rate',
    agencyCode: 'Agency Code',
    assignedCountry: 'Assigned Country',
    assignedState: 'Assigned State',
    nationalTargets: 'National Targets',
    regionalTargets: 'Regional Targets',
    previousOrganizations: 'Previous Organizations',
    previousLeadershipRole: 'Previous Leadership Role',
    strategyNotes: 'Strategy Notes',
    languagesSpoken: 'Languages Spoken',
    experienceYears: 'Experience (Years)',
    experience: 'Experience',
    previousPlatforms: 'Previous Platforms',
    previousCompany: 'Previous Company',
    currentDesignation: 'Current Designation',
    qualification: 'Highest Qualification',
    skills: 'Skills',
    moderationSkills: 'Moderation Skills',
    securityScenarioAnswer: 'Security Scenario Answer',
    userConflictScenarioAnswer: 'Conflict Handling Answer',
    typingSpeedWpm: 'Typing Speed (WPM)',
    helpdeskToolsExp: 'Helpdesk Tools Experience',
    shiftFlexibility: 'Shift Flexibility',
    shiftTiming: 'Shift Timing',
    supportLevel: 'Support Level',
    preferredChannels: 'Preferred Support Channels',
    adminExperienceYears: 'Admin Experience',
    executiveExperienceYears: 'Executive Experience',
    strategicPortfolio: 'Strategic Portfolio',
    executiveSecurityCode: 'Executive Security Code',
    priorExecutiveRole: 'Prior Executive Role',
    boardReference1: 'Board Reference 1',
    boardReference2: 'Board Reference 2',
    reference1: 'Reference 1',
    reference2: 'Reference 2',
    previousAdminCode: 'Previous Admin Code',
    managedTeamSize: 'Managed Team Size',
    monthlyTargetAgencies: 'Monthly Target Agencies',
    dailyActiveHours: 'Daily Active Hours',
    focusRegion: 'Focus Region',
    operatorCategory: 'Operator Category',
    bdCategory: 'BD Category',
    shiftPreference: 'Shift Preference',
    requestedCoinLimit: 'Requested Coin Limit',
    monthlyTurnover: 'Monthly Turnover',
    creditBalance: 'Initial Coin Credit Balance',
    businessReference: 'Business Reference',
    gstNo: 'GST / Tax Number',
    emergencyPhone: 'Emergency Phone',
    alternateMobile: 'Alternate Mobile',
    dob: 'Date of Birth',
    nickName: 'Nick Name',
    maritalStatus: 'Marital Status',
    pincode: 'Pincode',
    fullAddress: 'Full Address',
    address: 'Address',
    joiningDate: 'Joining Date',
    personalNote: 'Personal Note',
    whyJoinUs: 'Why Join Us',
    whyJoin: 'Why Join Us',
    parentOwner: 'Parent Owner',
    parentOperator: 'Parent Operator',
    parentSuperAdmin: 'Parent Super Admin',
    referralCode: 'Referral Code',
    roleCode: 'Role Code',
    hostCode: 'Host Code',
    specialCode: 'Special Code',
    aadhaarNo: 'Aadhaar Number',
    panNo: 'PAN Number',
    invitationToken: 'Invitation Token',
    invitationStatus: 'Invitation Status',
    agreedToTerms: 'Terms Accepted',
    agreedToNda: 'NDA Accepted',
    confirmedTrue: 'Declaration Confirmed',
};

const IGNORED_FIELD_KEYS = new Set([
    '_id',
    'id',
    '__v',
    'password',
    'plainpassword',
    'temporarypassword',
    'generatedpassword',
    'passwordbeforeapproval',
    'accountpassword',
    'documents',
    'attachments',
    'timeline',
    'reviewnotes',
    'device',
    'recruitmentappid',
    'hierarchypath',
    'ownerid',
    'operatorid',
    'countrymanagerid',
    'statemanagerid',
    'superadminid',
    'adminid',
    'bdleaderid',
    'bdid',
    'agencyid',
    'referraluserid',
    'assignedto',
    'createdby',
    'createdbyrole',
    'hiringscope',
    'voicewaveform',
    'profilephoto',
    'agencylogo',
    'agencylogourl',
    'managerphotourl',
    'photourl',
    'adharfront',
    'adharfronturl',
    'aadhaarfront',
    'aadhaarfronturl',
    'adharback',
    'adharbackurl',
    'aadhaarback',
    'aadhaarbackurl',
    'pan',
    'pancard',
    'pancardurl',
    'pancopyurl',
    'selfiewithidcard',
    'selfiewithidcardurl',
    'selfiewithid',
    'selfiewithidurl',
    'selfieurl',
    'govtidurl',
    'idproof',
    'idproofurl',
    'addressproof',
    'addressproofurl',
    'resume',
    'resumeurl',
    'resumepdfurl',
    'experienceletter',
    'experienceletterurl',
    'experienceproofurl',
    'educationcerturl',
    'securityconsenturl',
    'passportdocurl',
    'signedndaurl',
    'audio',
    'audiourl',
    'voice',
    'voiceurl',
    'voiceaudiourl',
    'voicesampleurl',
    'video',
    'videourl',
    'verificationvideourl',
    'portfolio',
]);

function toTitleLabel(key: string): string {
    if (CUSTOM_FIELD_LABELS[key]) return CUSTOM_FIELD_LABELS[key];
    return key
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .replace(/[_-]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase())
        .trim();
}

function formatFieldValue(val: any): string {
    if (val === null || val === undefined) return '';
    if (typeof val === 'boolean') return val ? 'Yes' : 'No';
    if (typeof val === 'number') return Number.isFinite(val) ? String(val) : '';
    if (typeof val === 'string') {
        const trimmed = val.trim();
        if (!trimmed) return '';
        if (/^data:(image|audio|video|application)\//i.test(trimmed)) return '';
        if (/^https?:\/\/.*\.(png|jpe?g|webp|gif|pdf|mp3|wav|mp4|webm|ogg)(\?.*)?$/i.test(trimmed)) return '';
        return trimmed;
    }
    if (Array.isArray(val)) {
        const parts = val
            .map((v) => formatFieldValue(v))
            .filter(Boolean);
        return parts.join(', ');
    }
    if (typeof val === 'object') {
        if (typeof val.name === 'string' && val.name.trim()) return val.name.trim();
        try {
            const pairs = Object.entries(val)
                .map(([k, v]) => {
                    const formatted = formatFieldValue(v);
                    return formatted ? `${toTitleLabel(k)}: ${formatted}` : '';
                })
                .filter(Boolean);
            return pairs.join(' | ');
        } catch {
            return '';
        }
    }
    return String(val).trim();
}

/**
 * Extracts all submitted non-secret, non-binary form fields from EMS Request / Recruitment payloads
 * so request pages always display every field submitted across every role form.
 */
export function extractAllSubmittedFormFields(sources: Array<Record<string, any> | null | undefined>): FormFieldDisplayItem[] {
    const merged: Record<string, any> = {};
    for (const src of sources) {
        if (src && typeof src === 'object' && !Array.isArray(src)) {
            for (const [k, v] of Object.entries(src)) {
                if (v !== undefined && v !== null && String(v).trim() !== '') {
                    merged[k] = v;
                }
            }
        }
    }

    const result: FormFieldDisplayItem[] = [];
    const seenLabels = new Set<string>();

    for (const [rawKey, rawVal] of Object.entries(merged)) {
        const lowerKey = rawKey.toLowerCase();
        if (IGNORED_FIELD_KEYS.has(lowerKey)) continue;
        if (lowerKey.endsWith('url') && typeof rawVal === 'string' && /^(https?:|data:|\/uploads)/i.test(rawVal.trim())) {
            continue;
        }

        const formatted = formatFieldValue(rawVal);
        if (!formatted) continue;

        const label = toTitleLabel(rawKey);
        const dedupeKey = `${label.toLowerCase()}::${formatted.toLowerCase()}`;
        if (seenLabels.has(dedupeKey)) continue;
        seenLabels.add(dedupeKey);

        result.push({
            key: rawKey,
            label,
            value: formatted,
        });
    }

    return result;
}
