'use client';

import React from 'react';
import UnifiedRoleRequestsPage from '@/components/dashboard/UnifiedRoleRequestsPage';

export default function SellerRequestsPage() {
    return (
        <UnifiedRoleRequestsPage
            roleTitle="Coin Seller"
            roleKey="seller"
            requestType="Seller Request"
            recruitmentRoleSlug="seller"
            accentGradient="from-yellow-400 via-amber-400 to-orange-400"
        />
    );
}
