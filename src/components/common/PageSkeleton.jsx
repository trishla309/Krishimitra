export default function PageSkeleton({ title = 'Loading...' }) {
  return (
    <div className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-pulse">
      {/* Top Header Skeleton */}
      <div className="rounded-2xl bg-white border border-[#E0DDD0] p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-48 sm:w-64 bg-stone-200 rounded-lg"></div>
          <div className="h-4 w-64 sm:w-96 bg-stone-100 rounded-md"></div>
        </div>
        <div className="h-8 w-28 bg-stone-100 rounded-xl"></div>
      </div>

      {/* Metric / Filter Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="rounded-2xl bg-white border border-[#E0DDD0] p-5 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="h-4 w-20 bg-stone-200 rounded"></div>
              <div className="w-8 h-8 rounded-lg bg-stone-100"></div>
            </div>
            <div className="h-6 w-28 bg-stone-300 rounded"></div>
            <div className="h-3 w-36 bg-stone-100 rounded"></div>
          </div>
        ))}
      </div>

      {/* Main Content Skeleton (Table / Form / Chart Area) */}
      <div className="rounded-2xl bg-white border border-[#E0DDD0] p-6 sm:p-8 space-y-4 shadow-xs">
        <div className="flex items-center justify-between pb-3 border-b border-[#E0DDD0]">
          <div className="h-5 w-40 bg-stone-200 rounded"></div>
          <div className="h-8 w-24 bg-stone-100 rounded-lg"></div>
        </div>
        <div className="space-y-3 pt-2">
          <div className="h-12 w-full bg-stone-100 rounded-xl"></div>
          <div className="h-12 w-full bg-stone-50 rounded-xl"></div>
          <div className="h-12 w-full bg-stone-100 rounded-xl"></div>
          <div className="h-12 w-full bg-stone-50 rounded-xl"></div>
          <div className="h-12 w-full bg-stone-100 rounded-xl"></div>
        </div>
      </div>
    </div>
  );
}
