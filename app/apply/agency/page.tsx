'use client';

import { useState, Suspense } from 'react';
import { toast } from 'sonner';
import { RoleCreateLayout, FormStep } from '@/components/role-create/RoleCreateLayout';
import { ReferralState } from '@/components/role-create/ReferralBanner';
import { YaroIdField } from '@/components/role-create/YaroIdField';
import { FileUpload } from '@/components/role-create/FileUpload';
import { apiClient } from '@/lib/apiClient';

const normalizeEmail = (value: string) => value
    .normalize('NFKC')
    .trim()
    .replace(/\s+/g, '')
    .toLowerCase();

const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizeEmail(value));

const AGENCY_STEPS: FormStep[] = [
    { id: 'business', title: 'Business Profile', description: 'Company & registration details' },
    { id: 'leadership', title: 'Agency Manager', description: 'Manager contact details' },
    { id: 'operations', title: 'Capacity & Payout', description: 'Hosts count and bank info' },
    { id: 'documents', title: 'Verification & Terms', description: 'Documents and agreement' },
];

function AgencyFormContent() {
    const [currentStep, setCurrentStep] = useState(0);
    const [referral, setReferral] = useState<ReferralState>({ code: '', isVerified: false, isLocked: false });
    const [yaroIdVerified, setYaroIdVerified] = useState(false);

    const [formData, setFormData] = useState({
        businessName: '',
        agencyLogoUrl: '',
        age: '',
        gender: 'female',
        registrationNo: '',
        businessAddress: '',
        city: '',
        state: '',
        district: '',
        country: 'India',

        managerName: '',
        email: '',
        phone: '',
        meethiLiveId: '',

        expectedHostCount: '10-25',
        targetMonthlyHours: '1000+',
        payoutUpiOrBank: '',

        panCopyUrl: '',
        adharFrontUrl: '',
        adharBackUrl: '',
        panCardUrl: '',
        selfieWithIdCardUrl: '',
        addressProofUrl: '',
        managerPhotoUrl: '',
        agreedToTerms: false,
    });

    const [submitting, setSubmitting] = useState(false);
    const [success, setSuccess] = useState(false);
    const [applicationId, setApplicationId] = useState('');

    const updateField = (field: string, value: any) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const validateCurrentStep = (): boolean => {
        if (currentStep === 0) {
            if (!formData.meethiLiveId.trim() || !yaroIdVerified) {
                toast.error('Please enter your Yaro User ID and click "Check ID" to verify before proceeding.');
                return false;
            }
            if (!formData.businessName.trim() || !formData.businessAddress.trim() || !formData.city.trim()) {
                toast.error('Please enter Business Name, City, and Address.');
                return false;
            }
        } else if (currentStep === 1) {
            if (!formData.managerName.trim() || !formData.email.trim() || !formData.phone.trim() || !formData.meethiLiveId.trim()) {
                toast.error('Manager Name, Email, Phone Number, and Yaro User ID are required.');
                return false;
            }
            if (!isValidEmail(formData.email)) {
                toast.error('Please enter a valid email address.');
                return false;
            }
        } else if (currentStep === 2) {
            if (!formData.payoutUpiOrBank.trim()) {
                toast.error('Please specify your Payout UPI ID or Bank Details.');
                return false;
            }
        }
        return true;
    };

    const handleStepChange = (newStep: number) => {
        if (newStep > currentStep) {
            if (!validateCurrentStep()) return;
        }
        setCurrentStep(newStep);
    };

    const handleSubmit = async () => {
        if (!validateCurrentStep()) return;

        if (!formData.meethiLiveId.trim() || !yaroIdVerified) {
            toast.error('Please verify your Yaro ID with Check ID before submitting.');
            return;
        }

        if (!referral.code || !referral.isVerified) {
            toast.error('A valid, verified Referral Code (e.g. D07A24) is required to apply.');
            return;
        }

        if (!formData.agreedToTerms) {
            toast.error('You must accept the terms and agency policies to submit.');
            return;
        }

        try {
            setSubmitting(true);
            const payload = {
                name: formData.businessName,
                agencyName: formData.businessName,
                agencyLogo: formData.agencyLogoUrl,
                yaroId: formData.meethiLiveId.trim(),
                userId: formData.meethiLiveId.trim(),
                age: formData.age ? Number(formData.age) : undefined,
                gender: formData.gender,
                email: normalizeEmail(formData.email),
                phone: formData.phone,
                role: 'agency',
                city: formData.city,
                state: formData.state,
                district: formData.district,
                country: formData.country,
                address: formData.businessAddress,
                referralCode: referral.code,
                documents: [
                    formData.adharFrontUrl ? { name: 'Aadhaar Front', documentType: 'AdharFront', url: formData.adharFrontUrl } : null,
                    formData.adharBackUrl ? { name: 'Aadhaar Back', documentType: 'AdharBack', url: formData.adharBackUrl } : null,
                    formData.panCardUrl || formData.panCopyUrl ? { name: 'PAN Card', documentType: 'PAN', url: formData.panCardUrl || formData.panCopyUrl } : null,
                    formData.selfieWithIdCardUrl ? { name: 'Selfie with ID Card', documentType: 'SelfieWithID', url: formData.selfieWithIdCardUrl } : null,
                    formData.addressProofUrl ? { name: 'Address Proof', documentType: 'AddressProof', url: formData.addressProofUrl } : null,
                    formData.managerPhotoUrl ? { name: 'Manager Photo', documentType: 'Photo', url: formData.managerPhotoUrl } : null,
                ].filter(Boolean),

                businessName: formData.businessName,
                managerName: formData.managerName,
                meethiLiveId: formData.meethiLiveId,
                expectedHostCount: formData.expectedHostCount,
                targetMonthlyHours: formData.targetMonthlyHours,
                payoutUpiOrBank: formData.payoutUpiOrBank,
            };

            const res = await apiClient.post('/api/recruitment/agency', payload);

            if (res.success && res.data) {
                setApplicationId(res.data.applicationId);
                setSuccess(true);
                toast.success('Agency Onboarding Application Submitted!');
                localStorage.removeItem('recruitment_draft_agency');
            } else {
                toast.error(res.message || 'Submission failed. Please check your data.');
            }
        } catch (error: any) {
            toast.error(error.message || 'Network error. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <RoleCreateLayout
            roleKey="agency"
            roleTitle="Agency Application Portal"
            roleSubtitle="Register your agency to onboard and manage live streaming talent on Yaro."
            badgeText="Official Agency Partner Onboarding"
            themeGradient="from-slate-950 via-purple-950 to-indigo-950"
            accentColor="purple"
            steps={AGENCY_STEPS}
            currentStep={currentStep}
            onStepChange={handleStepChange}
            onReferralVerified={setReferral}
            onSubmit={handleSubmit}
            submitting={submitting}
            success={success}
            applicationId={applicationId}
            formData={formData}
            canProceedNext={currentStep === 0 ? yaroIdVerified : true}
            nextBlockedMessage={currentStep === 0 && !yaroIdVerified ? 'Please enter your Yaro ID and click "Check ID" to unlock Next Step.' : undefined}
        >
            {/* Step 1: Business Profile */}
            {currentStep === 0 && (
                <div className="space-y-4">
                    <h3 className="text-lg font-bold text-white mb-2">1. Company & Business Details</h3>
                    <YaroIdField
                        value={formData.meethiLiveId}
                        accentFocusClass="focus:ring-purple-400"
                        onChange={(val, state) => {
                            updateField('meethiLiveId', val);
                            setYaroIdVerified(Boolean(state?.isVerified));
                        }}
                    />
                    <div>
                        <label className="text-xs font-semibold text-white/80 block mb-1">Agency / Business Name *</label>
                        <input
                            type="text"
                            value={formData.businessName}
                            onChange={e => updateField('businessName', e.target.value)}
                            placeholder="e.g. Royal Talent Management Agency"
                            className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/40 focus:ring-2 focus:ring-purple-400"
                        />
                    </div>
                    <div>
                        <FileUpload
                            label="Agency Logo Image"
                            name="agencyLogoUrl"
                            acceptedFormats={['png', 'jpg', 'jpeg', 'webp']}
                            value={formData.agencyLogoUrl}
                            onChange={(fileOrUrl) => {
                                if (typeof fileOrUrl === 'string') {
                                    updateField('agencyLogoUrl', fileOrUrl);
                                } else if (fileOrUrl instanceof File) {
                                    const reader = new FileReader();
                                    reader.onloadend = () => updateField('agencyLogoUrl', reader.result as string);
                                    reader.readAsDataURL(fileOrUrl);
                                }
                            }}
                        />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="text-xs font-semibold text-white/80 block mb-1">State *</label>
                            <input
                                type="text"
                                value={formData.state}
                                onChange={e => updateField('state', e.target.value)}
                                placeholder="e.g. Maharashtra"
                                className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/40 focus:ring-2 focus:ring-purple-400"
                            />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-white/80 block mb-1">District *</label>
                            <input
                                type="text"
                                value={formData.district}
                                onChange={e => updateField('district', e.target.value)}
                                placeholder="e.g. Mumbai City"
                                className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/40 focus:ring-2 focus:ring-purple-400"
                            />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="text-xs font-semibold text-white/80 block mb-1">City *</label>
                            <input
                                type="text"
                                value={formData.city}
                                onChange={e => updateField('city', e.target.value)}
                                placeholder="e.g. Mumbai"
                                className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/40 focus:ring-2 focus:ring-purple-400"
                            />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-white/80 block mb-1">Country</label>
                            <input
                                type="text"
                                value={formData.country}
                                onChange={e => updateField('country', e.target.value)}
                                className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-2.5 text-sm text-white focus:ring-2 focus:ring-purple-400"
                            />
                        </div>
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-white/80 block mb-1">Full Office Address *</label>
                        <textarea
                            rows={3}
                            value={formData.businessAddress}
                            onChange={e => updateField('businessAddress', e.target.value)}
                            placeholder="Enter complete office or business address"
                            className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/40 focus:ring-2 focus:ring-purple-400"
                        />
                    </div>
                </div>
            )}

            {/* Step 2: Manager & Contact */}
            {currentStep === 1 && (
                <div className="space-y-4">
                    <h3 className="text-lg font-bold text-white mb-2">2. Agency Manager & Contact Info</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                            <label className="text-xs font-semibold text-white/80 block mb-1">Agency Owner / Manager Name *</label>
                            <input
                                type="text"
                                value={formData.managerName}
                                onChange={e => updateField('managerName', e.target.value)}
                                placeholder="Full Name of Manager"
                                className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/40 focus:ring-2 focus:ring-purple-400"
                            />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-white/80 block mb-1">Manager Age</label>
                            <input
                                type="number"
                                min="18"
                                max="100"
                                value={formData.age}
                                onChange={e => updateField('age', e.target.value)}
                                placeholder="e.g. 28"
                                className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/40 focus:ring-2 focus:ring-purple-400"
                            />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-white/80 block mb-1">Gender</label>
                            <select
                                value={formData.gender}
                                onChange={e => updateField('gender', e.target.value)}
                                className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2.5 text-sm text-white focus:ring-2 focus:ring-purple-400"
                            >
                                <option value="female">Female</option>
                                <option value="male">Male</option>
                                <option value="other">Other</option>
                            </select>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="text-xs font-semibold text-white/80 block mb-1">Official Email Address *</label>
                            <input
                                type="email"
                                value={formData.email}
                                onChange={e => updateField('email', e.target.value)}
                                onBlur={e => updateField('email', normalizeEmail(e.target.value))}
                                inputMode="email"
                                autoCapitalize="none"
                                autoCorrect="off"
                                placeholder="agency@example.com"
                                className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/40 focus:ring-2 focus:ring-purple-400"
                            />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-white/80 block mb-1">Mobile / WhatsApp Number *</label>
                            <input
                                type="tel"
                                value={formData.phone}
                                onChange={e => updateField('phone', e.target.value)}
                                placeholder="+91 9876543210"
                                className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/40 focus:ring-2 focus:ring-purple-400"
                            />
                        </div>
                    </div>
                    <div>
                        <YaroIdField
                            value={formData.meethiLiveId}
                            accentFocusClass="focus:ring-purple-400"
                            onChange={(val, state) => {
                                updateField('meethiLiveId', val);
                                setYaroIdVerified(Boolean(state?.isVerified));
                            }}
                        />
                    </div>
                </div>
            )}

            {/* Step 3: Operational Capacity */}
            {currentStep === 2 && (
                <div className="space-y-4">
                    <h3 className="text-lg font-bold text-white mb-2">3. Operational Capacity & Financials</h3>
                    <div>
                        <label className="text-xs font-semibold text-white/80 block mb-1">Expected Active Live Hosts Managed</label>
                        <select
                            value={formData.expectedHostCount}
                            onChange={e => updateField('expectedHostCount', e.target.value)}
                            className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2.5 text-sm text-white focus:ring-2 focus:ring-purple-400"
                        >
                            <option value="5-10">5 - 10 Hosts</option>
                            <option value="10-25">10 - 25 Hosts</option>
                            <option value="25-50">25 - 50 Hosts</option>
                            <option value="50+">50+ Enterprise Hosts</option>
                        </select>
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-white/80 block mb-1">Target Monthly Streaming Hours</label>
                        <select
                            value={formData.targetMonthlyHours}
                            onChange={e => updateField('targetMonthlyHours', e.target.value)}
                            className="w-full bg-slate-900 border border-white/20 rounded-xl px-4 py-2.5 text-sm text-white focus:ring-2 focus:ring-purple-400"
                        >
                            <option value="500+">500+ Hours / Month</option>
                            <option value="1000+">1000+ Hours / Month</option>
                            <option value="2500+">2500+ Hours / Month</option>
                        </select>
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-white/80 block mb-1">Payout UPI ID / Bank Details *</label>
                        <input
                            type="text"
                            value={formData.payoutUpiOrBank}
                            onChange={e => updateField('payoutUpiOrBank', e.target.value)}
                            placeholder="e.g. agencyname@okaxis or HDFC Bank A/C: 501000..."
                            className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/40 focus:ring-2 focus:ring-purple-400"
                        />
                    </div>
                </div>
            )}

            {/* Step 4: Documents & Agreement */}
            {currentStep === 3 && (
                <div className="space-y-4">
                    <h3 className="text-lg font-bold text-white mb-2">4. Identity & Agency Verification Documents</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FileUpload
                            label="Aadhaar Card Front Side Document"
                            name="adharFrontUrl"
                            required
                            value={formData.adharFrontUrl}
                            onChange={(fileOrUrl) => {
                                if (typeof fileOrUrl === 'string') {
                                    updateField('adharFrontUrl', fileOrUrl);
                                } else if (fileOrUrl instanceof File) {
                                    const reader = new FileReader();
                                    reader.onloadend = () => updateField('adharFrontUrl', reader.result as string);
                                    reader.readAsDataURL(fileOrUrl);
                                }
                            }}
                        />
                        <FileUpload
                            label="Aadhaar Card Back Side Document"
                            name="adharBackUrl"
                            required
                            value={formData.adharBackUrl}
                            onChange={(fileOrUrl) => {
                                if (typeof fileOrUrl === 'string') {
                                    updateField('adharBackUrl', fileOrUrl);
                                } else if (fileOrUrl instanceof File) {
                                    const reader = new FileReader();
                                    reader.onloadend = () => updateField('adharBackUrl', reader.result as string);
                                    reader.readAsDataURL(fileOrUrl);
                                }
                            }}
                        />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FileUpload
                            label="PAN Card / Tax Registration Document"
                            name="panCardUrl"
                            required
                            value={formData.panCardUrl || formData.panCopyUrl}
                            onChange={(fileOrUrl) => {
                                if (typeof fileOrUrl === 'string') {
                                    updateField('panCardUrl', fileOrUrl);
                                    updateField('panCopyUrl', fileOrUrl);
                                } else if (fileOrUrl instanceof File) {
                                    const reader = new FileReader();
                                    reader.onloadend = () => {
                                        updateField('panCardUrl', reader.result as string);
                                        updateField('panCopyUrl', reader.result as string);
                                    };
                                    reader.readAsDataURL(fileOrUrl);
                                }
                            }}
                        />
                        <FileUpload
                            label="Selfie with ID Card"
                            name="selfieWithIdCardUrl"
                            required
                            value={formData.selfieWithIdCardUrl}
                            onChange={(fileOrUrl) => {
                                if (typeof fileOrUrl === 'string') {
                                    updateField('selfieWithIdCardUrl', fileOrUrl);
                                } else if (fileOrUrl instanceof File) {
                                    const reader = new FileReader();
                                    reader.onloadend = () => updateField('selfieWithIdCardUrl', reader.result as string);
                                    reader.readAsDataURL(fileOrUrl);
                                }
                            }}
                        />
                        <FileUpload
                            label="Agency Business Profile / CV Document"
                            name="addressProofUrl"
                            required
                            value={formData.addressProofUrl}
                            onChange={(fileOrUrl) => {
                                if (typeof fileOrUrl === 'string') {
                                    updateField('addressProofUrl', fileOrUrl);
                                } else if (fileOrUrl instanceof File) {
                                    const reader = new FileReader();
                                    reader.onloadend = () => updateField('addressProofUrl', reader.result as string);
                                    reader.readAsDataURL(fileOrUrl);
                                }
                            }}
                        />
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-white/80 block mb-1">Manager Passport Photo URL</label>
                        <input
                            type="url"
                            value={formData.managerPhotoUrl}
                            onChange={e => updateField('managerPhotoUrl', e.target.value)}
                            placeholder="Photo link"
                            className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/40 focus:ring-2 focus:ring-purple-400"
                        />
                    </div>

                    <div className="pt-3">
                        <label className="flex items-start gap-3 cursor-pointer bg-white/5 p-4 rounded-xl border border-white/10 hover:bg-white/10 transition-all">
                            <input
                                type="checkbox"
                                checked={formData.agreedToTerms}
                                onChange={e => updateField('agreedToTerms', e.target.checked)}
                                className="w-5 h-5 mt-0.5 accent-purple-500 rounded"
                            />
                            <span className="text-xs text-white/80 leading-relaxed">
                                I confirm that all information provided above is accurate. I agree to comply with Yaro Agency Partner guidelines, host management policies, and revenue settlement rules.
                            </span>
                        </label>
                    </div>
                </div>
            )}
        </RoleCreateLayout>
    );
}

export default function AgencyApplyPage() {
    return (
        <Suspense fallback={<div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">Loading Agency Portal...</div>}>
            <AgencyFormContent />
        </Suspense>
    );
}
