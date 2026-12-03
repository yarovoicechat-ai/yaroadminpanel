'use client';

import React from 'react';
import UnifiedRoleRequestsPage from '@/components/dashboard/UnifiedRoleRequestsPage';

export default function AgencyRequestsPage() {
    return (
        <UnifiedRoleRequestsPage
            roleTitle="Agency"
            roleKey="agency"
            requestType="Agency Request"
            createHref="/agencies/add"
            createLabel="Add Agency"
            accentGradient="from-pink-400 via-rose-400 to-amber-400"
        />
    );
}
