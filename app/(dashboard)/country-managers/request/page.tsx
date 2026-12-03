'use client';

import React from 'react';
import UnifiedRoleRequestsPage from '@/components/dashboard/UnifiedRoleRequestsPage';

export default function CountryManagerRequestsPage() {
    return (
        <UnifiedRoleRequestsPage
            roleTitle="Country Manager"
            roleKey="country-manager"
            requestType="Country Manager Request"
            recruitmentRoleSlug="country-manager"
            createHref="/country-managers/create"
            createLabel="Add Country Manager"
            accentGradient="from-emerald-400 via-teal-400 to-cyan-400"
        />
    );
}
