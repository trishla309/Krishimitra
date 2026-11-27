import PageSkeleton from './PageSkeleton';

export default function DashboardLoadingSkeleton({ title }) {
  return (
    <div className="min-h-screen bg-[#F4F3E8] text-[#1F2A20] flex flex-col lg:flex-row">
      {/* Desktop Persistent Sidebar Skeleton */}
      <aside className="hidden lg:flex lg:w-64 xl:w-72 bg-white border-r border-[#E0DDD0] flex-col justify-between shrink-0 min-h-screen sticky top-0 h-screen p-6 space-y-5">
        <div className="space-y-5">
          {/* Logo Skeleton */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#245A3A]/20 animate-pulse"></div>
            <div className="space-y-1.5">
              <div className="h-5 w-28 bg-stone-200 rounded animate-pulse"></div>
              <div className="h-3 w-16 bg-stone-100 rounded animate-pulse"></div>
            </div>
          </div>

          {/* Nav Items Skeleton */}
          <div className="space-y-2 pt-3">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="h-10 w-full bg-stone-100 rounded-xl animate-pulse"></div>
            ))}
          </div>
        </div>

        <div className="h-8 w-full bg-stone-50 rounded-xl animate-pulse"></div>
      </aside>

      {/* Main View Area Skeleton */}
      <div className="flex-1 flex flex-col min-w-0">
        <PageSkeleton title={title} />
      </div>
    </div>
  );
}
