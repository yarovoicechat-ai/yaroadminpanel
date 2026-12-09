'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { toast } from 'sonner';
import { ShieldAlert, ArrowLeft, Key } from 'lucide-react';
import Link from 'next/link';
import { apiClient } from '@/lib/apiClient';
import { YaroIdField } from '@/components/role-create/YaroIdField';

export default function AddAdminPage() {
    const router = useRouter();
    const [name, setName] = useState('');
    const [yaroId, setYaroId] = useState('');
    const [yaroIdVerified, setYaroIdVerified] = useState(false);
    const [email, setEmail] = useState('');
    const [mobile, setMobile] = useState('');
    const [country, setCountry] = useState('India');
    const [state, setState] = useState('');
    const [city, setCity] = useState('');
    const [password, setPassword] = useState('Admin@123');
    const [loading, setLoading] = useState(false);

    const handleAddAdminSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim() || !email.trim() || !mobile.trim() || !yaroId.trim()) {
            toast.error('Full Name, Yaro User ID, Email, and Mobile Number are required.');
            return;
        }
        if (!yaroIdVerified) {
            toast.error('Please click "Check ID" to verify Yaro ID before submitting.');
            return;
        }

        setLoading(true);
        try {
            const response = await apiClient.post('/api/ems/requests', {
                requestType: 'Admin Request',
                data: {
                    name: name.trim(),
                    yaroId: yaroId.trim(),
                    userId: yaroId.trim(),
                    meethiChatId: yaroId.trim(),
                    email: email.trim(),
                    phoneNumber: mobile.trim(),
                    country: country.trim() || 'India',
                    state: state.trim(),
                    city: city.trim(),
                    password: password.trim() || undefined,
                },
            });

            if (response.success || response.data) {
                toast.success(`Admin request for "${name}" saved as PENDING! Redirecting to Request Page...`);
                router.push('/admins/request');
            } else {
                toast.error(response.message || 'Failed to submit admin request');
            }
        } catch (error: any) {
            toast.error(error?.message || 'Failed to register admin profile');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6 max-w-xl mx-auto">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Link href="/admins">
                        <Button variant="outline" size="sm" className="font-bold">
                            <ArrowLeft size={16} className="mr-1" /> Back
                        </Button>
                    </Link>
                    <h2 className="text-3xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">Add Admin</h2>
                </div>
            </div>

            <Card className="glass-card">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-slate-200">
                        <ShieldAlert className="text-primary animate-pulse" />
                        Create Admin Account
                    </CardTitle>
                    <CardDescription>Submit an Admin request with a verified Yaro User ID for approval.</CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleAddAdminSubmit} className="space-y-4">
                        <YaroIdField
                            variant="dashboard"
                            value={yaroId}
                            accentFocusClass="focus:ring-primary"
                            onChange={(val, stateVal) => {
                                setYaroId(val);
                                setYaroIdVerified(Boolean(stateVal?.isVerified));
                            }}
                        />

                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-300">Admin Display Name *</label>
                            <Input
                                placeholder="e.g. Vikram Batra"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-300">Email Address *</label>
                            <Input
                                type="email"
                                placeholder="vikram@yaroapp.in"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-300">Mobile Number *</label>
                            <Input
                                type="tel"
                                placeholder="+91 98765 43210"
                                value={mobile}
                                onChange={(e) => setMobile(e.target.value)}
                                required
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div className="space-y-1">
                                <label className="text-xs font-semibold text-slate-300">Country</label>
                                <Input value={country} onChange={(e) => setCountry(e.target.value)} />
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-semibold text-slate-300">State</label>
                                <Input value={state} onChange={(e) => setState(e.target.value)} placeholder="State" />
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-semibold text-slate-300">City</label>
                                <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-300">Assigned Password</label>
                            <div className="relative">
                                <Input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                />
                                <Key className="absolute right-3 top-3 h-4 w-4 text-muted-foreground" />
                            </div>
                        </div>

                        <Button type="submit" className="w-full font-bold mt-2" disabled={loading || !yaroIdVerified}>
                            {loading ? 'Submitting Admin Request...' : !yaroIdVerified ? 'Check Yaro ID to Submit' : 'Submit Admin Request'}
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
