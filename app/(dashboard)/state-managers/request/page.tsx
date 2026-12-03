'use client';

import React from 'react';
import UnifiedRoleRequestsPage from '@/components/dashboard/UnifiedRoleRequestsPage';

export default function StateManagerRequestsPage() {
    return (
        <UnifiedRoleRequestsPage
            roleTitle="State Manager"
            roleKey="state-manager"
            requestType="State Manager Request"
            recruitmentRoleSlug="state-manager"
            createHref="/state-managers/create"
            createLabel="Add State Manager"
            accentGradient="from-teal-400 via-cyan-400 to-sky-400"
        />
    );
}
