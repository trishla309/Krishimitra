import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCurrentSession } from '@/lib/auth';
import connectDB from '@/lib/db';
import User from '@/models/User';
import AdminSidebar from '@/components/layout/AdminSidebar';
import AdminDashboardView from '@/components/admin/AdminDashboardView';
import { getAdminSystemStats, getMandiDataQualityAudit } from '@/services/adminService';

export const metadata = {
  title: 'Admin Dashboard & Data Management | KrishiMitra',
  description: 'Administrative portal for mandi data management, data quality audits, and official Agmarknet ingestion.',
};

export default async function AdminPage() {
  const session = await getCurrentSession();
  if (!session || !session.userId) {
    redirect('/login?callbackUrl=/admin');
  }

  await connectDB();
  const user = await User.findById(session.userId).lean();

  // Strict server-side authorization: only users with role === 'admin' can access
  if (!user || user.role !== 'admin') {
    redirect('/dashboard');
  }

  const [stats, audit] = await Promise.all([
    getAdminSystemStats(),
    getMandiDataQualityAudit(),
  ]);

  const serializableUser = {
    ...user,
    _id: user._id.toString(),
    role: user.role || 'farmer',
    createdAt: user.createdAt?.toISOString(),
    updatedAt: user.updatedAt?.toISOString(),
  };

  return (
    <div className="min-h-screen bg-[#F4F3E8] text-[#1F2A20] flex flex-col lg:flex-row">
      {/* Dedicated Admin Console Sidebar */}
      <AdminSidebar user={serializableUser} />

      {/* Main Admin Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <Suspense fallback={<div className="p-8 text-center text-sm text-[#5B6C5D]">Loading Admin Console...</div>}>
          <AdminDashboardView
            initialStats={stats}
            initialAudit={audit}
            user={serializableUser}
          />
        </Suspense>
      </div>
    </div>
  );
}

