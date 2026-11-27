'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import LogoutButton from '@/components/common/LogoutButton';

export default function AdminSidebar({ user }) {
  const pathname = usePathname();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const adminNavItems = [
    {
      id: 'overview',
      name: 'System Health & Overview',
      href: '/admin?tab=overview',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 006 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0118 16.5h-2.25m-7.5 0h7.5m-7.5 0l-1 3m8.5-3l1 3m0 0l.5 1.5m-.5-1.5h-9.5m0 0l-.5 1.5m.75-9l3-3 2.25 2.25L15 7.5" />
        </svg>
      ),
      badge: 'Live',
    },
    {
      id: 'users',
      name: 'Farmers & User Directory',
      href: '/admin?tab=users',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
        </svg>
      ),
      badge: 'RBAC',
    },
    {
      id: 'diagnoses',
      name: 'AI Crop Doctor Telemetry',
      href: '/admin?tab=diagnoses',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
        </svg>
      ),
      badge: 'Vision AI',
    },
    {
      id: 'records',
      name: 'Mandi APMC Repository',
      href: '/admin?tab=records',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 5.625c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125" />
        </svg>
      ),
      badge: 'Database',
    },
    {
      id: 'audit',
      name: 'Agmarknet Quality Audit',
      href: '/admin?tab=audit',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
        </svg>
      ),
      badge: 'Integrity',
    },
    {
      id: 'import',
      name: 'Batch Historical Ingestion',
      href: '/admin?tab=import',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
        </svg>
      ),
      badge: 'Loader',
    },
  ];

  return (
    <>
      {/* Mobile Top Bar */}
      <div className="lg:hidden bg-slate-900 text-white p-4 flex items-center justify-between sticky top-0 z-40 border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center font-black text-sm">
            ADM
          </div>
          <div>
            <span className="font-bold text-sm block">KrishiMitra</span>
            <span className="text-[10px] text-amber-400 font-mono tracking-wider">ADMIN CONSOLE</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsMobileOpen(!isMobileOpen)}
          className="p-2 rounded-lg text-slate-300 hover:bg-slate-800"
        >
          {isMobileOpen ? '✕' : '☰'}
        </button>
      </div>

      {/* Mobile Drawer */}
      {isMobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex">
          <div className="w-72 bg-slate-900 text-white h-full p-5 flex flex-col justify-between shadow-2xl">
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div>
                  <span className="font-bold text-base block text-white">KrishiMitra</span>
                  <span className="text-[10px] text-amber-400 font-mono tracking-wider">ADMINISTRATION</span>
                </div>
                <button onClick={() => setIsMobileOpen(false)} className="text-slate-400">✕</button>
              </div>

              <nav className="space-y-1.5">
                {adminNavItems.map((item) => (
                  <Link
                    key={item.name}
                    href={item.href}
                    onClick={() => setIsMobileOpen(false)}
                    className="flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-amber-400">{item.icon}</span>
                      <span>{item.name}</span>
                    </div>
                  </Link>
                ))}
              </nav>
            </div>

            <div className="pt-4 border-t border-slate-800 space-y-2">
              <Link
                href="/dashboard"
                className="block text-center text-xs py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium"
              >
                ← Return to Farmer Portal
              </Link>
            </div>
          </div>
          <div className="flex-1" onClick={() => setIsMobileOpen(false)}></div>
        </div>
      )}

      {/* Desktop Persistent Admin Sidebar */}
      <aside className="hidden lg:flex lg:w-64 xl:w-72 bg-slate-900 text-slate-100 border-r border-slate-800 flex-col justify-between shrink-0 min-h-screen sticky top-0 h-screen overflow-y-auto">
        <div className="p-6 space-y-6">
          {/* Admin Header */}
          <div className="flex items-center gap-3 pb-4 border-b border-slate-800">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-extrabold text-base shadow-md">
              🛡️
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-white block">
                Admin Console
              </span>
              <span className="text-[10px] text-amber-400 font-mono uppercase tracking-widest block font-bold">
                KrishiMitra Governance
              </span>
            </div>
          </div>

          {/* User Badge */}
          <div className="p-3.5 rounded-xl bg-slate-800/80 border border-slate-700/80 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-white truncate">{user?.fullName || 'Administrator'}</span>
              <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30">
                Superuser
              </span>
            </div>
            <p className="text-[10px] text-slate-400 truncate">{user?.email}</p>
          </div>

          {/* Admin Navigation Links */}
          <nav className="space-y-1.5" aria-label="Admin Navigation">
            {adminNavItems.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white transition-all group"
              >
                <div className="flex items-center gap-3">
                  <span className="text-slate-400 group-hover:text-amber-400 transition-colors">
                    {item.icon}
                  </span>
                  <span>{item.name}</span>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-md bg-slate-800 text-slate-400 border border-slate-700">
                  {item.badge}
                </span>
              </Link>
            ))}
          </nav>
        </div>

        {/* Admin Footer with Clear Switch to Farmer View */}
        <div className="p-5 border-t border-slate-800 bg-slate-950/60 space-y-3">
          <Link
            href="/dashboard"
            className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all flex items-center justify-center gap-2 border border-slate-700 shadow-xs"
          >
            <span>🌾</span>
            <span>Switch to Farmer View</span>
          </Link>

          <div className="text-[10px] text-slate-500 text-center font-mono">
            Isolated Role: <span className="text-amber-400 font-semibold">Administrator</span>
          </div>
        </div>
      </aside>
    </>
  );
}
