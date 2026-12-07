'use client';

import React from 'react';
import UnifiedRoleRequestsPage from '@/components/dashboard/UnifiedRoleRequestsPage';

export default function BDLeaderRequestsPage() {
    return (
        <UnifiedRoleRequestsPage
            roleTitle="BD Leader"
            roleKey="bd-leader"
            requestType="BD Leader Request"
            recruitmentRoleSlug="bd-leader"
            createHref="/bd-leaders/create"
            createLabel="Add BD Leader"
            accentGradient="from-violet-400 via-purple-400 to-fuchsia-400"
        />
    );
}
