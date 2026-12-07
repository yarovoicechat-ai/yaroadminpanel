'use client';

import React from 'react';
import UnifiedRoleRequestsPage from '@/components/dashboard/UnifiedRoleRequestsPage';

export default function BDRequestsPage() {
    return (
        <UnifiedRoleRequestsPage
            roleTitle="BD"
            roleKey="bd"
            requestType="BD Request"
            recruitmentRoleSlug="bd"
            createHref="/bds/create"
            createLabel="Add BD"
            accentGradient="from-sky-400 via-blue-400 to-indigo-400"
        />
    );
}
