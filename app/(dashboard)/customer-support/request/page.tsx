'use client';

import React from 'react';
import UnifiedRoleRequestsPage from '@/components/dashboard/UnifiedRoleRequestsPage';

export default function CustomerSupportRequestsPage() {
    return (
        <UnifiedRoleRequestsPage
            roleTitle="Customer Support"
            roleKey="customer-support"
            requestType="Customer Support Request"
            recruitmentRoleSlug="customer-service"
            accentGradient="from-cyan-400 via-sky-400 to-blue-400"
        />
    );
}
