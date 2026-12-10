import { redirect } from 'next/navigation';
import { getCurrentSession } from '@/lib/auth';
import connectDB from '@/lib/db';
import User from '@/models/User';
import DashboardSidebar from '@/components/layout/DashboardSidebar';

// Route Group (farmer) Layout: protects all nested farmer pages via server-side JWT cookie check
export default async function FarmerLayout({ children }) {
    // Verify HTTP-only km_auth_token cookie on the server before rendering any protected UI
    const session = await getCurrentSession();
    if (!session || !session.userId) {
        redirect('/login'); // Server-side redirect prevents unauthenticated access
    }

    await connectDB();
    // .select('-password') strips sensitive fields; .lean() returns a plain JS object
    const user = await User.findById(session.userId).select('-password').lean();
    if (!user) {
        redirect('/login');
    }

    // Convert MongoDB ObjectId and Date instances to strings so Next.js can serialize props to Client Components
    const serializableUser = {
        ...user,
        _id: user._id.toString(),
        createdAt: user.createdAt?.toISOString(),
        updatedAt: user.updatedAt?.toISOString(),
    };

    return (
        <div className="min-h-screen bg-[#F4F3E8] text-[#1F2A20] flex flex-col lg:flex-row">
            {/* Persistent Sidebar & Mobile Header */}
            <DashboardSidebar user={serializableUser} />

            {/* Main Right-Hand Content Panel */}
            <div className="flex-1 flex flex-col min-w-0">
                {children}
            </div>
        </div>
    );
}

