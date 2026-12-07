'use client';

import React from 'react';
import UnifiedRoleRequestsPage from '@/components/dashboard/UnifiedRoleRequestsPage';

const ADMIN_EXTRA_PARAMS = { role: 'admin' };

export default function AdminRequestsPage() {
    return (
        <UnifiedRoleRequestsPage
            roleTitle="Admin"
            roleKey="admin"
            requestType="Admin Request"
            recruitmentRoleSlug="admin"
            extraQueryParams={ADMIN_EXTRA_PARAMS}
            createHref="/admins/add"
            createLabel="Add Admin"
            accentGradient="from-blue-400 via-indigo-400 to-cyan-400"
        />
    );
}
