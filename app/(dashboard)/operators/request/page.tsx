'use client';

import React from 'react';
import UnifiedRoleRequestsPage from '@/components/dashboard/UnifiedRoleRequestsPage';

export default function OperatorRequestsPage() {
    return (
        <UnifiedRoleRequestsPage
            roleTitle="Operator"
            roleKey="operator"
            requestType="Operator Request"
            recruitmentRoleSlug="operator"
            accentGradient="from-amber-400 via-orange-400 to-rose-400"
        />
    );
}
