'use client';

import React from 'react';
import UnifiedRoleRequestsPage from '@/components/dashboard/UnifiedRoleRequestsPage';

export default function SuperAdminRequestsPage() {
    return (
        <UnifiedRoleRequestsPage
            roleTitle="Super Admin"
            roleKey="super-admin"
            requestType="Super Admin Request"
            recruitmentRoleSlug="super-admin"
            createHref="/super-admins/create"
            createLabel="Add Super Admin"
            accentGradient="from-purple-400 via-indigo-400 to-blue-400"
        />
    );
}
