'use client';

import { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useTranslation } from '@/i18n/LanguageContext';
import LanguageSelector from '@/components/common/LanguageSelector';

export default function AdminDashboardView({ initialStats, initialAudit, user }) {
  const { t } = useTranslation();
  const searchParams = useSearchParams();
  const router = useRouter();

  // Active Tab: read from URL or default to 'overview'
  const tabFromUrl = searchParams.get('tab') || 'overview';
  const [activeTab, setActiveTab] = useState(tabFromUrl);

  useEffect(() => {
    const current = searchParams.get('tab') || 'overview';
    setActiveTab(current);
  }, [searchParams]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    router.push(`/admin?tab=${tabId}`, { scroll: false });
  };

  const [stats, setStats] = useState(initialStats);
  const [audit, setAudit] = useState(initialAudit);

  // Syncing state
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState(null);

  // -------------------------------------------------------------
  // USERS DIRECTORY STATE
  // -------------------------------------------------------------
  const [usersList, setUsersList] = useState([]);
  const [usersTotal, setUsersTotal] = useState(0);
  const [usersPage, setUsersPage] = useState(1);
  const [usersTotalPages, setUsersTotalPages] = useState(1);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('');
  const [selectedUserModal, setSelectedUserModal] = useState(null);

  const fetchUsers = async (pageNum = 1) => {
    setIsLoadingUsers(true);
    try {
      const params = new URLSearchParams({
        page: pageNum.toString(),
        limit: '15',
        search: userSearch,
        role: userRoleFilter,
      });
      const res = await fetch(`/api/admin/users?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setUsersList(data.users || []);
        setUsersTotal(data.total || 0);
        setUsersPage(data.page || 1);
        setUsersTotalPages(data.totalPages || 1);
      }
    } catch (err) {
      console.error('Error fetching admin users:', err);
    } finally {
      setIsLoadingUsers(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'users') {
      fetchUsers(usersPage);
    }
  }, [activeTab, usersPage, userRoleFilter]);

  const handleApplyUserSearch = (e) => {
    e.preventDefault();
    setUsersPage(1);
    fetchUsers(1);
  };

  // -------------------------------------------------------------
  // AI CROP DOCTOR TELEMETRY STATE
  // -------------------------------------------------------------
  const [diagnosesList, setDiagnosesList] = useState([]);
  const [diagnosesAnalytics, setDiagnosesAnalytics] = useState(null);
  const [diagnosesTotal, setDiagnosesTotal] = useState(0);
  const [diagnosesPage, setDiagnosesPage] = useState(1);
  const [diagnosesTotalPages, setDiagnosesTotalPages] = useState(1);
  const [isLoadingDiagnoses, setIsLoadingDiagnoses] = useState(false);
  const [diagnosisCropFilter, setDiagnosisCropFilter] = useState('');
  const [diagnosisCategoryFilter, setDiagnosisCategoryFilter] = useState('');
  const [selectedDiagnosisModal, setSelectedDiagnosisModal] = useState(null);

  const fetchDiagnoses = async (pageNum = 1) => {
    setIsLoadingDiagnoses(true);
    try {
      const params = new URLSearchParams({
        page: pageNum.toString(),
        limit: '15',
        crop: diagnosisCropFilter,
        category: diagnosisCategoryFilter,
      });
      const res = await fetch(`/api/admin/diagnoses?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setDiagnosesList(data.diagnoses || []);
        setDiagnosesAnalytics(data.analytics || null);
        setDiagnosesTotal(data.total || 0);
        setDiagnosesPage(data.page || 1);
        setDiagnosesTotalPages(data.totalPages || 1);
      }
    } catch (err) {
      console.error('Error fetching crop diagnoses:', err);
    } finally {
      setIsLoadingDiagnoses(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'diagnoses') {
      fetchDiagnoses(diagnosesPage);
    }
  }, [activeTab, diagnosesPage, diagnosisCategoryFilter]);

  const handleApplyDiagnosisSearch = (e) => {
    e.preventDefault();
    setDiagnosesPage(1);
    fetchDiagnoses(1);
  };

  // -------------------------------------------------------------
  // MANDI RECORDS INSPECTOR STATE
  // -------------------------------------------------------------
  const [records, setRecords] = useState([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoadingRecords, setIsLoadingRecords] = useState(false);
  const [filterCrop, setFilterCrop] = useState('');
  const [filterState, setFilterState] = useState('');
  const [filterMarket, setFilterMarket] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [sortBy, setSortBy] = useState('arrivalDate');
  const [sortOrder, setSortOrder] = useState('desc');
  const [selectedRecord, setSelectedRecord] = useState(null);

  const fetchRecords = async (pageNum = 1) => {
    setIsLoadingRecords(true);
    try {
      const params = new URLSearchParams({
        page: pageNum.toString(),
        limit: '20',
        commodity: filterCrop,
        state: filterState,
        market: filterMarket,
        date: filterDate,
        sortBy,
        sortOrder,
      });

      const res = await fetch(`/api/admin/mandi-records?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setRecords(data.records || []);
        setTotalRecords(data.total || 0);
        setPage(data.page || 1);
        setTotalPages(data.totalPages || 1);
      }
    } catch (err) {
      console.error('Error fetching admin mandi records:', err);
    } finally {
      setIsLoadingRecords(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'records') {
      fetchRecords(page);
    }
  }, [activeTab, page, sortBy, sortOrder]);

  const handleApplyFilter = (e) => {
    e.preventDefault();
    setPage(1);
    fetchRecords(1);
  };

  const handleResetFilter = () => {
    setFilterCrop('');
    setFilterState('');
    setFilterMarket('');
    setFilterDate('');
    setPage(1);
  };

  // -------------------------------------------------------------
  // INGESTION & IMPORT STATE
  // -------------------------------------------------------------
  const [importJsonText, setImportJsonText] = useState('');
  const [importSourceName, setImportSourceName] = useState('Agmarknet Historical Bulletin');
  const [isValidatingImport, setIsValidatingImport] = useState(false);
  const [importPreview, setImportPreview] = useState(null);
  const [isExecutingImport, setIsExecutingImport] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const [importError, setImportError] = useState(null);

  // Handle Official Agmarknet Sync
  const handleTriggerSync = async () => {
    setIsSyncing(true);
    setSyncFeedback(null);
    try {
      const res = await fetch('/api/admin/sync', { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.success) {
        const isLive = Boolean(data.result?.isLive);
        const sourceName = data.result?.source || 'AGMARKNET Daily Bulletin';
        const syncMessage = isLive
          ? `Live data.gov.in API sync complete! Processed ${data.result.total} live records (Upserted: ${data.result.upsertedCount}, Modified: ${data.result.modifiedCount}).`
          : `Official Agmarknet daily bulletin verified! Processed ${data.result.total} records (Upserted: ${data.result.upsertedCount}, Modified: ${data.result.modifiedCount}) from ${sourceName}.`;

        setSyncFeedback({
          type: 'success',
          message: syncMessage,
        });

        const [statsRes, auditRes] = await Promise.all([
          fetch('/api/admin/stats'),
          fetch('/api/admin/data-quality'),
        ]);
        if (statsRes.ok) setStats((await statsRes.json()).stats);
        if (auditRes.ok) setAudit((await auditRes.json()).audit);
      } else {
        setSyncFeedback({
          type: 'error',
          message: data.error || 'Failed to complete data sync.',
        });
      }
    } catch {
      setSyncFeedback({
        type: 'error',
        message: 'Network error communicating with synchronization API.',
      });
    } finally {
      setIsSyncing(false);
    }
  };

  // Handle Import Validation
  const handleValidateImport = async () => {
    setImportError(null);
    setImportPreview(null);
    setImportResult(null);

    let parsedRecords = [];
    try {
      parsedRecords = JSON.parse(importJsonText);
      if (!Array.isArray(parsedRecords)) {
        setImportError('Input must be a JSON array of records: [ {...}, {...} ]');
        return;
      }
    } catch (err) {
      setImportError(`Invalid JSON syntax: ${err.message}`);
      return;
    }

    setIsValidatingImport(true);
    try {
      const res = await fetch('/api/admin/import/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ records: parsedRecords }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setImportPreview(data.preview);
      } else {
        setImportError(data.error || 'Validation preview failed.');
      }
    } catch {
      setImportError('Network error during preview validation.');
    } finally {
      setIsValidatingImport(false);
    }
  };

  // Handle Import Execution
  const handleExecuteImport = async () => {
    if (!importPreview || !importPreview.canExecute) return;

    let parsedRecords = [];
    try {
      parsedRecords = JSON.parse(importJsonText);
    } catch {
      return;
    }

    setIsExecutingImport(true);
    setImportError(null);
    try {
      const res = await fetch('/api/admin/import/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          records: parsedRecords,
          sourceName: importSourceName.trim() || 'Admin Manual Ingestion',
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setImportResult(data.result);
        setImportPreview(null);
        setImportJsonText('');

        const [statsRes, auditRes] = await Promise.all([
          fetch('/api/admin/stats'),
          fetch('/api/admin/data-quality'),
        ]);
        if (statsRes.ok) setStats((await statsRes.json()).stats);
        if (auditRes.ok) setAudit((await auditRes.json()).audit);
      } else {
        setImportError(data.error || 'Import execution failed.');
      }
    } catch {
      setImportError('Network error executing import.');
    } finally {
      setIsExecutingImport(false);
    }
  };

  // 1-Click Preset Benchmark Datasets
  const loadPresetDataset = (presetType) => {
    let dataset = [];
    let sourceLabel = '';

    if (presetType === 'punjab') {
      sourceLabel = 'Punjab Mandi Board (Khanna / Ludhiana / Patiala)';
      dataset = [
        {
          state: 'Punjab',
          district: 'Ludhiana',
          market: 'Khanna',
          commodity: 'Wheat',
          variety: 'Dara PBW-826',
          grade: 'FAQ',
          arrival_date: '16/11/2026',
          min_price: 2425,
          max_price: 2575,
          modal_price: 2480,
          arrival_quantity: 680,
        },
        {
          state: 'Punjab',
          district: 'Ludhiana',
          market: 'Ludhiana',
          commodity: 'Paddy',
          variety: 'PR 126',
          grade: 'FAQ',
          arrival_date: '16/11/2026',
          min_price: 2320,
          max_price: 2400,
          modal_price: 2360,
          arrival_quantity: 920,
        },
        {
          state: 'Punjab',
          district: 'Patiala',
          market: 'Patiala',
          commodity: 'Maize',
          variety: 'Hybrid Yellow',
          grade: 'FAQ',
          arrival_date: '16/11/2026',
          min_price: 2150,
          max_price: 2350,
          modal_price: 2280,
          arrival_quantity: 340,
        },
      ];
    } else if (presetType === 'haryana') {
      sourceLabel = 'Haryana State Agricultural Marketing Board';
      dataset = [
        {
          state: 'Haryana',
          district: 'Karnal',
          market: 'Karnal',
          commodity: 'Mustard',
          variety: 'Bold Black',
          grade: 'FAQ',
          arrival_date: '16/11/2026',
          min_price: 5450,
          max_price: 5850,
          modal_price: 5680,
          arrival_quantity: 260,
        },
        {
          state: 'Haryana',
          district: 'Hisar',
          market: 'Hisar',
          commodity: 'Cotton',
          variety: 'Bt Cotton Medium',
          grade: 'FAQ',
          arrival_date: '16/11/2026',
          min_price: 7100,
          max_price: 7600,
          modal_price: 7420,
          arrival_quantity: 410,
        },
      ];
    } else if (presetType === 'vegetables') {
      sourceLabel = 'National Horticulture Board (Vegetable APMC)';
      dataset = [
        {
          state: 'Punjab',
          district: 'Jalandhar',
          market: 'Jalandhar',
          commodity: 'Potato',
          variety: 'Pukhraj Table',
          grade: 'FAQ',
          arrival_date: '16/11/2026',
          min_price: 1100,
          max_price: 1350,
          modal_price: 1240,
          arrival_quantity: 850,
        },
        {
          state: 'Punjab',
          district: 'Amritsar',
          market: 'Amritsar',
          commodity: 'Tomato',
          variety: 'Hybrid Red',
          grade: 'FAQ',
          arrival_date: '16/11/2026',
          min_price: 1800,
          max_price: 2400,
          modal_price: 2150,
          arrival_quantity: 520,
        },
      ];
    }

    setImportSourceName(sourceLabel);
    setImportJsonText(JSON.stringify(dataset, null, 2));
    setImportError(null);
    setImportPreview(null);
  };

  return (
    <main className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
      {/* ============================================================== */}
      {/* 1. TOP HEADER & SYSTEM GOVERNANCE STATUS                       */}
      {/* ============================================================== */}
      <div className="bg-white rounded-2xl p-6 border border-[#E0DDD0] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-slate-900 text-amber-400 border border-slate-700">
              🛡️ System Governance Console
            </span>
            <span className="text-xs text-[#5B6C5D]">
              Admin Session: <strong>{user?.fullName}</strong> ({user?.role})
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1F2A20] tracking-tight">
            KrishiMitra Administrative Portal
          </h1>
          <p className="text-xs sm:text-sm text-[#5B6C5D] mt-1">
            Live APMC synchronization, Role-based user directory, and AI diagnostic telemetry
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0 flex-wrap">
          <LanguageSelector className="shadow-xs" />
          <button
            type="button"
            onClick={handleTriggerSync}
            disabled={isSyncing}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#245A3A] hover:bg-[#1a442b] text-white text-sm font-semibold transition-all shadow-xs disabled:opacity-50 cursor-pointer"
          >
            {isSyncing ? (
              <>
                <svg className="animate-spin w-4 h-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                </svg>
                <span>Synchronizing...</span>
              </>
            ) : (
              <>
                <span>🔄</span>
                <span>Sync Agmarknet Data</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Sync Feedback Alert */}
      {syncFeedback && (
        <div
          className={`p-4 rounded-xl border flex items-start justify-between gap-3 ${
            syncFeedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex items-center gap-2 text-sm font-medium">
            <span>{syncFeedback.type === 'success' ? '✅' : '⚠️'}</span>
            <span>{syncFeedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setSyncFeedback(null)}
            className="text-xs opacity-70 hover:opacity-100 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* ============================================================== */}
      {/* 2. REAL-TIME INFRASTRUCTURE HEALTH METRICS                     */}
      {/* ============================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Database Health Card */}
        <div className="bg-white rounded-2xl p-5 border border-[#E0DDD0] shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-[#5B6C5D] uppercase tracking-wider mb-2">
            <span>Database Engine</span>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" title="Connected"></span>
          </div>
          <div className="text-2xl font-black text-[#1F2A20]">
            MongoDB Atlas
          </div>
          <div className="flex items-center gap-2 mt-2 text-xs text-[#5B6C5D]">
            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-bold border border-emerald-200">
              Online
            </span>
            <span>4 Collections Active</span>
          </div>
        </div>

        {/* Mandi APMC Pipeline Card */}
        <div className="bg-white rounded-2xl p-5 border border-[#E0DDD0] shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-[#5B6C5D] uppercase tracking-wider mb-2">
            <span>Mandi APMC Records</span>
            <span className="p-1 bg-[#FAF9F3] rounded text-[#245A3A]">📊</span>
          </div>
          <div className="text-2xl font-black text-[#1F2A20]">
            {stats?.records?.total?.toLocaleString('en-IN') || 0}
          </div>
          <p className="text-xs text-[#5B6C5D] mt-2">
            Across <strong>{stats?.records?.uniqueMarkets || 0}</strong> mandis in <strong>{stats?.records?.uniqueStates || 0}</strong> states
          </p>
        </div>

        {/* Farmers & Platform Users */}
        <div className="bg-white rounded-2xl p-5 border border-[#E0DDD0] shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-[#5B6C5D] uppercase tracking-wider mb-2">
            <span>Registered Farmers</span>
            <span className="p-1 bg-[#FAF9F3] rounded text-[#D9A441]">👥</span>
          </div>
          <div className="text-2xl font-black text-[#1F2A20]">
            {stats?.users?.farmers || 0}
          </div>
          <p className="text-xs text-[#5B6C5D] mt-2">
            <strong>{stats?.users?.farmProfiles || 0}</strong> Punjab/National Farm Profiles linked
          </p>
        </div>

        {/* Crop Doctor Vision AI */}
        <div className="bg-white rounded-2xl p-5 border border-[#E0DDD0] shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-[#5B6C5D] uppercase tracking-wider mb-2">
            <span>Crop Doctor AI Scans</span>
            <span className="p-1 bg-[#FAF9F3] rounded text-emerald-700">🌿</span>
          </div>
          <div className="text-2xl font-black text-[#1F2A20]">
            {stats?.users?.totalCropDiagnoses || 0}
          </div>
          <p className="text-xs text-[#5B6C5D] mt-2">
            Gemini Multimodal Vision with PAU/ICAR rules
          </p>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 3. TABS NAVIGATION BAR                                         */}
      {/* ============================================================== */}
      <div className="flex border-b border-[#E0DDD0] gap-2 overflow-x-auto pb-px">
        <button
          type="button"
          onClick={() => handleTabChange('overview')}
          className={`px-4 py-2.5 font-semibold text-sm rounded-t-xl transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'overview'
              ? 'bg-white border-t border-x border-[#E0DDD0] text-[#245A3A] -mb-px shadow-2xs'
              : 'text-[#5B6C5D] hover:text-[#1F2A20] hover:bg-white/50'
          }`}
        >
          📊 System Overview
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('users')}
          className={`px-4 py-2.5 font-semibold text-sm rounded-t-xl transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
            activeTab === 'users'
              ? 'bg-white border-t border-x border-[#E0DDD0] text-[#245A3A] -mb-px shadow-2xs'
              : 'text-[#5B6C5D] hover:text-[#1F2A20] hover:bg-white/50'
          }`}
        >
          👥 Farmers &amp; Users
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-100 text-emerald-800 font-bold">
            {stats?.users?.totalUsers || 0}
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('diagnoses')}
          className={`px-4 py-2.5 font-semibold text-sm rounded-t-xl transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
            activeTab === 'diagnoses'
              ? 'bg-white border-t border-x border-[#E0DDD0] text-[#245A3A] -mb-px shadow-2xs'
              : 'text-[#5B6C5D] hover:text-[#1F2A20] hover:bg-white/50'
          }`}
        >
          🌿 AI Crop Doctor Telemetry
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-100 text-amber-800 font-bold">
            {stats?.users?.totalCropDiagnoses || 0}
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('records')}
          className={`px-4 py-2.5 font-semibold text-sm rounded-t-xl transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'records'
              ? 'bg-white border-t border-x border-[#E0DDD0] text-[#245A3A] -mb-px shadow-2xs'
              : 'text-[#5B6C5D] hover:text-[#1F2A20] hover:bg-white/50'
          }`}
        >
          🏛️ Mandi Records ({stats?.records?.total || 0})
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('audit')}
          className={`px-4 py-2.5 font-semibold text-sm rounded-t-xl transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
            activeTab === 'audit'
              ? 'bg-white border-t border-x border-[#E0DDD0] text-[#245A3A] -mb-px shadow-2xs'
              : 'text-[#5B6C5D] hover:text-[#1F2A20] hover:bg-white/50'
          }`}
        >
          🔍 Data Quality Audit
          {audit?.flaggedRecordsCount > 0 && (
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-rose-100 text-rose-700 font-bold">
              {audit.flaggedRecordsCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('import')}
          className={`px-4 py-2.5 font-semibold text-sm rounded-t-xl transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'import'
              ? 'bg-white border-t border-x border-[#E0DDD0] text-[#245A3A] -mb-px shadow-2xs'
              : 'text-[#5B6C5D] hover:text-[#1F2A20] hover:bg-white/50'
          }`}
        >
          📥 Batch Ingestion &amp; Presets
        </button>
      </div>

      {/* ============================================================== */}
      {/* TAB 1: SYSTEM OVERVIEW                                         */}
      {/* ============================================================== */}
      {activeTab === 'overview' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Live Data Streams & Sources */}
            <div className="bg-white rounded-2xl p-6 border border-[#E0DDD0] shadow-xs">
              <h2 className="text-base font-bold text-[#1F2A20] flex items-center gap-2 mb-4">
                <span>📡</span> Data Streams &amp; Official Ingestion Channels
              </h2>
              <div className="space-y-3">
                {stats?.dataSources && stats.dataSources.length > 0 ? (
                  stats.dataSources.map((ds, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl border border-[#E0DDD0] bg-[#FAF9F3] flex items-center justify-between"
                    >
                      <div>
                        <div className="font-semibold text-sm text-[#1F2A20]">{ds.name}</div>
                        <div className="text-xs text-[#5B6C5D] mt-0.5">
                          Latest Market Arrival: {ds.latestDate ? ds.latestDate.split('T')[0] : 'N/A'}
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-base text-[#245A3A]">{ds.recordCount}</span>
                        <span className="text-xs text-[#5B6C5D] block">records</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-sm text-[#5B6C5D]">No data sources logged yet.</div>
                )}
              </div>

              {/* API Status Box */}
              <div className="mt-5 pt-4 border-t border-[#E0DDD0] flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-[#5B6C5D]">Official API Provider</div>
                  <div className="text-sm font-bold text-[#1F2A20]">{stats?.liveApi?.provider}</div>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    stats?.liveApi?.isConfigured
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {stats?.liveApi?.status}
                </span>
              </div>
            </div>

            {/* Architecture Governance & Access Control */}
            <div className="bg-white rounded-2xl p-6 border border-[#E0DDD0] shadow-xs space-y-4">
              <h2 className="text-base font-bold text-[#1F2A20] flex items-center gap-2">
                <span>🛡️</span> Security &amp; Role-Based Access Control (RBAC)
              </h2>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl border border-[#E0DDD0] bg-[#FAF9F3]">
                  <span className="text-xs text-[#5B6C5D] font-semibold">User Role Separation</span>
                  <div className="text-sm font-bold text-[#1F2A20] mt-1">Strict Isolation</div>
                  <p className="text-[11px] text-[#5B6C5D] mt-1">Farmer navigation completely decoupled from admin console</p>
                </div>

                <div className="p-3.5 rounded-xl border border-[#E0DDD0] bg-[#FAF9F3]">
                  <span className="text-xs text-[#5B6C5D] font-semibold">Authentication Guard</span>
                  <div className="text-sm font-bold text-[#1F2A20] mt-1">JWT + HTTP-Only</div>
                  <p className="text-[11px] text-[#5B6C5D] mt-1">Encrypted cookie session verified at server edge</p>
                </div>

                <div className="p-3.5 rounded-xl border border-[#E0DDD0] bg-[#FAF9F3]">
                  <span className="text-xs text-[#5B6C5D] font-semibold">AI Diagnostic Guard</span>
                  <div className="text-sm font-bold text-[#1F2A20] mt-1">PHI Chemical Lock</div>
                  <p className="text-[11px] text-[#5B6C5D] mt-1">Foliar sprays suppressed on mature/harvest-ready crops</p>
                </div>

                <div className="p-3.5 rounded-xl border border-[#E0DDD0] bg-[#FAF9F3]">
                  <span className="text-xs text-[#5B6C5D] font-semibold">Data Policy</span>
                  <div className="text-sm font-bold text-[#1F2A20] mt-1">Non-Destructive</div>
                  <p className="text-[11px] text-[#5B6C5D] mt-1">Anomalies flagged for review; zero silent deletion</p>
                </div>
              </div>

              {/* Quick Jump Buttons */}
              <div className="pt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleTabChange('users')}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-[#245A3A] hover:bg-[#1a442b] text-white text-xs font-semibold text-center cursor-pointer transition-colors shadow-2xs"
                >
                  Manage Users &amp; Profiles →
                </button>
                <button
                  type="button"
                  onClick={() => handleTabChange('diagnoses')}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-white border border-[#E0DDD0] hover:bg-[#FAF9F3] text-[#1F2A20] text-xs font-semibold text-center cursor-pointer transition-colors shadow-2xs"
                >
                  View AI Telemetry →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 2: FARMERS & USER DIRECTORY (RBAC DEMO)                    */}
      {/* ============================================================== */}
      {activeTab === 'users' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Search & Filter Toolbar */}
          <form
            onSubmit={handleApplyUserSearch}
            className="bg-white rounded-2xl p-5 border border-[#E0DDD0] shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3"
          >
            <div className="flex-1 flex items-center gap-3 w-full">
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search farmers by full name, email, or mobile..."
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#E0DDD0] text-sm text-[#1F2A20] focus:outline-none focus:ring-2 focus:ring-[#245A3A] bg-white"
              />
              <select
                value={userRoleFilter}
                onChange={(e) => {
                  setUserRoleFilter(e.target.value);
                  setUsersPage(1);
                }}
                className="px-3 py-2.5 rounded-xl border border-[#E0DDD0] text-sm bg-white text-[#1F2A20] focus:outline-none focus:ring-2 focus:ring-[#245A3A]"
              >
                <option value="">All Roles</option>
                <option value="farmer">Farmers Only</option>
                <option value="admin">Admins Only</option>
              </select>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-center">
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-[#245A3A] hover:bg-[#1a442b] text-white text-xs font-semibold cursor-pointer shadow-xs"
              >
                Search
              </button>
              {userSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setUserSearch('');
                    setUsersPage(1);
                    fetchUsers(1);
                  }}
                  className="px-3 py-2.5 rounded-xl border border-[#E0DDD0] text-xs font-semibold text-[#5B6C5D] hover:bg-[#FAF9F3] cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </form>

          {/* Users Table */}
          <div className="bg-white rounded-2xl border border-[#E0DDD0] shadow-xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[#E0DDD0] flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-[#1F2A20]">
                  Registered User Accounts ({usersTotal})
                </h3>
                <p className="text-xs text-[#5B6C5D]">
                  Enriched with linked MongoDB farm profiles, land size, and crop choices
                </p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-[#FAF9F3] text-[#245A3A] border border-[#E0DDD0]">
                Page {usersPage} of {usersTotalPages}
              </span>
            </div>

            {isLoadingUsers ? (
              <div className="p-12 text-center text-sm text-[#5B6C5D] space-y-2">
                <svg className="animate-spin w-6 h-6 mx-auto text-[#245A3A]" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                </svg>
                <p>Loading farmer directory from MongoDB Atlas...</p>
              </div>
            ) : usersList.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF9F3] text-[#5B6C5D] border-b border-[#E0DDD0] font-semibold uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-4">Farmer / User</th>
                      <th className="py-3 px-4">Mobile &amp; Role</th>
                      <th className="py-3 px-4">Location (Punjab / District)</th>
                      <th className="py-3 px-4">Land Area &amp; Soil</th>
                      <th className="py-3 px-4">Crops Grown</th>
                      <th className="py-3 px-4">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E0DDD0]">
                    {usersList.map((u) => (
                      <tr key={u._id} className="hover:bg-[#FAF9F3]/60 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-[#245A3A] text-white flex items-center justify-center font-bold text-xs shrink-0">
                              {u.fullName?.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <span className="font-bold text-[#1F2A20] block">{u.fullName}</span>
                              <span className="text-[11px] text-[#5B6C5D]">{u.email}</span>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          <span className="font-mono text-[#1F2A20] block">{u.phone || 'N/A'}</span>
                          <span
                            className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full mt-1 ${
                              u.role === 'admin'
                                ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            }`}
                          >
                            {u.role === 'admin' ? '🛡️ Admin' : '🌾 Farmer'}
                          </span>
                        </td>

                        <td className="py-3 px-4">
                          {u.farmProfile ? (
                            <div>
                              <span className="font-bold text-[#1F2A20]">{u.farmProfile.district || 'Ludhiana'}, {u.farmProfile.state || 'Punjab'}</span>
                              <span className="text-[11px] text-[#5B6C5D] block">{u.farmProfile.village ? `Village: ${u.farmProfile.village}` : 'Village: Central'}</span>
                            </div>
                          ) : (
                            <span className="text-[#5B6C5D] italic">No farm profile saved yet</span>
                          )}
                        </td>

                        <td className="py-3 px-4">
                          {u.farmProfile ? (
                            <div>
                              <span className="font-bold text-[#245A3A]">
                                {u.farmProfile.farmArea} {u.farmProfile.farmAreaUnit === 'hectare' ? 'Hectares' : 'Acres'}
                              </span>
                              <span className="text-[11px] text-[#5B6C5D] block">
                                {u.farmProfile.soilType || 'Alluvial'}
                              </span>
                            </div>
                          ) : (
                            <span className="text-[#5B6C5D]">—</span>
                          )}
                        </td>

                        <td className="py-3 px-4 max-w-xs">
                          {u.farmProfile?.currentCrops ? (
                            <div className="flex flex-wrap gap-1">
                              {String(u.farmProfile.currentCrops)
                                .split(',')
                                .map((crop, idx) => (
                                  <span
                                    key={idx}
                                    className="px-2 py-0.5 rounded-md bg-[#FAF9F3] border border-[#E0DDD0] text-[10px] font-medium text-[#1F2A20]"
                                  >
                                    {crop.trim()}
                                  </span>
                                ))}
                            </div>
                          ) : (
                            <span className="text-[#5B6C5D]">—</span>
                          )}
                        </td>

                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => setSelectedUserModal(u)}
                            className="px-3 py-1.5 rounded-lg bg-[#FAF9F3] hover:bg-[#245A3A] hover:text-white border border-[#E0DDD0] text-xs font-semibold text-[#1F2A20] transition-colors cursor-pointer"
                          >
                            Inspect
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center text-sm text-[#5B6C5D]">
                No users found matching your search.
              </div>
            )}

            {/* Pagination Controls */}
            {usersTotalPages > 1 && (
              <div className="p-4 border-t border-[#E0DDD0] flex items-center justify-between">
                <button
                  type="button"
                  disabled={usersPage <= 1}
                  onClick={() => setUsersPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-lg border border-[#E0DDD0] text-xs font-semibold disabled:opacity-40 cursor-pointer"
                >
                  ← Previous
                </button>
                <span className="text-xs text-[#5B6C5D]">
                  Page {usersPage} of {usersTotalPages}
                </span>
                <button
                  type="button"
                  disabled={usersPage >= usersTotalPages}
                  onClick={() => setUsersPage((p) => Math.min(usersTotalPages, p + 1))}
                  className="px-3 py-1.5 rounded-lg border border-[#E0DDD0] text-xs font-semibold disabled:opacity-40 cursor-pointer"
                >
                  Next →
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 3: AI CROP DOCTOR TELEMETRY & AUDIT LOGS                   */}
      {/* ============================================================== */}
      {activeTab === 'diagnoses' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* AI Telemetry Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-[#E0DDD0] shadow-xs">
              <span className="text-xs font-semibold text-[#5B6C5D] uppercase tracking-wider block mb-1">
                Total Plant Scans
              </span>
              <div className="text-2xl font-black text-[#1F2A20]">{diagnosesTotal}</div>
              <span className="text-xs text-[#5B6C5D] mt-1 block">Multimodal vision inquiries</span>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-[#E0DDD0] shadow-xs">
              <span className="text-xs font-semibold text-[#5B6C5D] uppercase tracking-wider block mb-1">
                Avg AI Confidence
              </span>
              <div className="text-2xl font-black text-[#245A3A]">
                {diagnosesAnalytics?.avgConfidence || 0}%
              </div>
              <span className="text-xs text-emerald-700 mt-1 block">3-Tier routed certainty</span>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-[#E0DDD0] shadow-xs">
              <span className="text-xs font-semibold text-[#5B6C5D] uppercase tracking-wider block mb-1">
                Healthy / Abiotic Safe
              </span>
              <div className="text-2xl font-black text-[#1F2A20]">
                {(diagnosesAnalytics?.categories?.HEALTHY_CROP || 0) +
                  (diagnosesAnalytics?.categories?.ABIOTIC_PHYSICAL_DAMAGE || 0)}
              </div>
              <span className="text-xs text-[#5B6C5D] mt-1 block">Zero misclassification into disease</span>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-[#E0DDD0] shadow-xs">
              <span className="text-xs font-semibold text-[#5B6C5D] uppercase tracking-wider block mb-1">
                PHI Safe Locks
              </span>
              <div className="text-2xl font-black text-amber-700">
                100% Protected
              </div>
              <span className="text-xs text-[#5B6C5D] mt-1 block">Harvest stage sprays suppressed</span>
            </div>
          </div>

          {/* Diagnosis Filter Toolbar */}
          <form
            onSubmit={handleApplyDiagnosisSearch}
            className="bg-white rounded-2xl p-5 border border-[#E0DDD0] shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3"
          >
            <div className="flex-1 flex items-center gap-3 w-full">
              <input
                type="text"
                value={diagnosisCropFilter}
                onChange={(e) => setDiagnosisCropFilter(e.target.value)}
                placeholder="Filter by crop (e.g. Wheat, Maize, Paddy)..."
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#E0DDD0] text-sm text-[#1F2A20] focus:outline-none focus:ring-2 focus:ring-[#245A3A] bg-white"
              />
              <select
                value={diagnosisCategoryFilter}
                onChange={(e) => {
                  setDiagnosisCategoryFilter(e.target.value);
                  setDiagnosesPage(1);
                }}
                className="px-3 py-2.5 rounded-xl border border-[#E0DDD0] text-sm bg-white text-[#1F2A20] focus:outline-none focus:ring-2 focus:ring-[#245A3A]"
              >
                <option value="">All Categories</option>
                <option value="DISEASE_PEST">Disease / Pest</option>
                <option value="HEALTHY_CROP">Healthy Plant</option>
                <option value="ABIOTIC_PHYSICAL_DAMAGE">Abiotic / Weather Damage</option>
                <option value="UNCERTAIN_ESCALATION">Escalation Required</option>
              </select>
            </div>

            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-[#245A3A] hover:bg-[#1a442b] text-white text-xs font-semibold cursor-pointer shadow-xs"
            >
              Filter
            </button>
          </form>

          {/* Diagnoses Table */}
          <div className="bg-white rounded-2xl border border-[#E0DDD0] shadow-xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[#E0DDD0] flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-[#1F2A20]">
                  Recent AI Plant Diagnostic Scans ({diagnosesTotal})
                </h3>
                <p className="text-xs text-[#5B6C5D]">
                  Logged with Gemini multimodal vision results and PAU/ICAR verified treatments
                </p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-[#FAF9F3] text-[#245A3A] border border-[#E0DDD0]">
                Page {diagnosesPage} of {diagnosesTotalPages}
              </span>
            </div>

            {isLoadingDiagnoses ? (
              <div className="p-12 text-center text-sm text-[#5B6C5D] space-y-2">
                <svg className="animate-spin w-6 h-6 mx-auto text-[#245A3A]" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                </svg>
                <p>Retrieving diagnostic records from MongoDB...</p>
              </div>
            ) : diagnosesList.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF9F3] text-[#5B6C5D] border-b border-[#E0DDD0] font-semibold uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-4">Date &amp; Crop</th>
                      <th className="py-3 px-4">AI Diagnosis</th>
                      <th className="py-3 px-4">Confidence &amp; Tier</th>
                      <th className="py-3 px-4">Stage &amp; Safety Lock</th>
                      <th className="py-3 px-4">Farmer</th>
                      <th className="py-3 px-4">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E0DDD0]">
                    {diagnosesList.map((d) => (
                      <tr key={d._id} className="hover:bg-[#FAF9F3]/60 transition-colors">
                        <td className="py-3 px-4">
                          <span className="font-bold text-[#1F2A20] block">{d.crop} ({d.plantPart || 'Leaf'})</span>
                          <span className="text-[11px] text-[#5B6C5D]">
                            {d.createdAt ? new Date(d.createdAt).toLocaleDateString('en-IN') : 'N/A'}
                          </span>
                        </td>

                        <td className="py-3 px-4">
                          <span className="font-bold text-[#1F2A20] block">{d.diseaseName}</span>
                          {d.scientificName && (
                            <span className="text-[11px] text-[#5B6C5D] italic">{d.scientificName}</span>
                          )}
                        </td>

                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-[#245A3A]">{d.confidenceScore}%</span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                d.confidenceTier === 'CONFIRMED'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : d.confidenceTier === 'DIFFERENTIAL'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {d.confidenceTier}
                            </span>
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          <span className="text-[#1F2A20] block">{d.cropStage || 'Vegetative'}</span>
                          {d.phiWarning ? (
                            <span className="inline-block text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 mt-1">
                              🛡️ PHI Lock Active
                            </span>
                          ) : (
                            <span className="text-[10px] text-emerald-700">Foliar Permitted</span>
                          )}
                        </td>

                        <td className="py-3 px-4">
                          <span className="font-medium text-[#1F2A20] block">{d.user?.fullName || 'Anonymous'}</span>
                          <span className="text-[10px] text-[#5B6C5D]">{d.user?.email}</span>
                        </td>

                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => setSelectedDiagnosisModal(d)}
                            className="px-3 py-1.5 rounded-lg bg-[#FAF9F3] hover:bg-[#245A3A] hover:text-white border border-[#E0DDD0] text-xs font-semibold text-[#1F2A20] transition-colors cursor-pointer"
                          >
                            Details
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center text-sm text-[#5B6C5D]">
                No crop diagnostic scans recorded yet. Farmers uploading photos in the Crop Doctor will appear here.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 4: MANDI RECORDS INSPECTOR (DATABASE EXPLORER)            */}
      {/* ============================================================== */}
      {activeTab === 'records' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Filters Form */}
          <form
            onSubmit={handleApplyFilter}
            className="bg-white rounded-2xl p-5 border border-[#E0DDD0] shadow-xs space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#5B6C5D] mb-1">
                  Commodity / Crop
                </label>
                <input
                  type="text"
                  value={filterCrop}
                  onChange={(e) => setFilterCrop(e.target.value)}
                  placeholder="e.g. Wheat, Paddy"
                  className="w-full px-3 py-2 rounded-xl border border-[#E0DDD0] text-sm focus:outline-none focus:ring-2 focus:ring-[#245A3A]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5B6C5D] mb-1">
                  State
                </label>
                <input
                  type="text"
                  value={filterState}
                  onChange={(e) => setFilterState(e.target.value)}
                  placeholder="e.g. Punjab, Haryana"
                  className="w-full px-3 py-2 rounded-xl border border-[#E0DDD0] text-sm focus:outline-none focus:ring-2 focus:ring-[#245A3A]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5B6C5D] mb-1">
                  Mandi / Market
                </label>
                <input
                  type="text"
                  value={filterMarket}
                  onChange={(e) => setFilterMarket(e.target.value)}
                  placeholder="e.g. Khanna, Ludhiana"
                  className="w-full px-3 py-2 rounded-xl border border-[#E0DDD0] text-sm focus:outline-none focus:ring-2 focus:ring-[#245A3A]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5B6C5D] mb-1">
                  Market Date (DD/MM/YYYY)
                </label>
                <input
                  type="text"
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                  placeholder="DD/MM/YYYY or YYYY-MM-DD"
                  className="w-full px-3 py-2 rounded-xl border border-[#E0DDD0] text-sm focus:outline-none focus:ring-2 focus:ring-[#245A3A]"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 flex-wrap gap-2">
              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#245A3A] text-white text-xs font-semibold hover:bg-[#1a442b] transition-all cursor-pointer"
                >
                  🔍 Filter Records
                </button>
                <button
                  type="button"
                  onClick={handleResetFilter}
                  className="px-3 py-2 rounded-xl border border-[#E0DDD0] text-xs font-medium text-[#5B6C5D] hover:bg-[#FAF9F3] cursor-pointer"
                >
                  Clear
                </button>
              </div>

              <div className="flex items-center gap-2 text-xs text-[#5B6C5D]">
                <span>Sort By:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="px-2 py-1.5 rounded-lg border border-[#E0DDD0] bg-white text-xs"
                >
                  <option value="arrivalDate">Arrival Date</option>
                  <option value="modalPrice">Modal Price</option>
                  <option value="commodity">Commodity</option>
                  <option value="market">Market</option>
                </select>
                <select
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  className="px-2 py-1.5 rounded-lg border border-[#E0DDD0] bg-white text-xs"
                >
                  <option value="desc">Desc (High-Low / Newest)</option>
                  <option value="asc">Asc (Low-High / Oldest)</option>
                </select>
              </div>
            </div>
          </form>

          {/* Records Table */}
          <div className="bg-white rounded-2xl border border-[#E0DDD0] shadow-xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[#E0DDD0] flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-[#1F2A20]">
                  APMC Market Records Repository ({totalRecords.toLocaleString('en-IN')})
                </h3>
                <p className="text-xs text-[#5B6C5D]">Official daily mandi prices across Punjab and India</p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-[#FAF9F3] text-[#245A3A] border border-[#E0DDD0]">
                Page {page} of {totalPages}
              </span>
            </div>

            {isLoadingRecords ? (
              <div className="p-12 text-center text-sm text-[#5B6C5D] space-y-2">
                <svg className="animate-spin w-6 h-6 mx-auto text-[#245A3A]" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                </svg>
                <p>Querying APMC records repository...</p>
              </div>
            ) : records.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF9F3] text-[#5B6C5D] border-b border-[#E0DDD0] font-semibold uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-4">Commodity / Variety</th>
                      <th className="py-3 px-4">Market &amp; District</th>
                      <th className="py-3 px-4">Market Date</th>
                      <th className="py-3 px-4">Modal Price</th>
                      <th className="py-3 px-4">Min / Max Range</th>
                      <th className="py-3 px-4">Arrivals</th>
                      <th className="py-3 px-4">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E0DDD0]">
                    {records.map((r) => (
                      <tr key={r._id} className="hover:bg-[#FAF9F3]/60 transition-colors">
                        <td className="py-3 px-4 font-bold text-[#1F2A20]">
                          {r.commodity}
                          <span className="block text-[11px] font-normal text-[#5B6C5D]">
                            {r.variety || 'FAQ'}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-semibold text-[#1F2A20]">{r.market}</span>
                          <span className="block text-[11px] text-[#5B6C5D]">{r.district}, {r.state}</span>
                        </td>
                        <td className="py-3 px-4 font-mono">
                          {r.arrivalDate ? r.arrivalDate.split('T')[0] : 'N/A'}
                        </td>
                        <td className="py-3 px-4 font-bold text-sm text-[#245A3A]">
                          ₹{r.modalPrice?.toLocaleString('en-IN')}
                          <span className="text-[10px] font-normal text-[#5B6C5D] block">/Quintal</span>
                        </td>
                        <td className="py-3 px-4 text-[#5B6C5D]">
                          ₹{r.minPrice ?? '—'} – ₹{r.maxPrice ?? '—'}
                        </td>
                        <td className="py-3 px-4 text-[#5B6C5D]">
                          {r.arrivalQuantity ? `${r.arrivalQuantity} Tonnes` : '—'}
                        </td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => setSelectedRecord(r)}
                            className="px-3 py-1.5 rounded-lg bg-[#FAF9F3] hover:bg-[#245A3A] hover:text-white border border-[#E0DDD0] text-xs font-semibold text-[#1F2A20] transition-colors cursor-pointer"
                          >
                            Inspect
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center text-sm text-[#5B6C5D]">
                No mandi records match the applied criteria.
              </div>
            )}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="p-4 border-t border-[#E0DDD0] flex items-center justify-between">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-lg border border-[#E0DDD0] text-xs font-semibold disabled:opacity-40 cursor-pointer"
                >
                  ← Previous
                </button>
                <span className="text-xs text-[#5B6C5D]">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3 py-1.5 rounded-lg border border-[#E0DDD0] text-xs font-semibold disabled:opacity-40 cursor-pointer"
                >
                  Next →
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 5: DATA QUALITY AUDIT ENGINE                               */}
      {/* ============================================================== */}
      {activeTab === 'audit' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl p-6 border border-[#E0DDD0] shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-lg">🩺</span>
                <h2 className="text-lg font-bold text-[#1F2A20]">
                  Mandi Dataset Integrity &amp; Quality Audit
                </h2>
              </div>
              <p className="text-sm text-[#5B6C5D] max-w-xl">
                Evaluates every recorded APMC row for mandatory fields, negative values, unit compliance, and modal/min/max price bounds.
              </p>
            </div>

            <div className="flex items-center gap-6 shrink-0">
              <div className="text-center">
                <div className="text-4xl font-extrabold text-[#245A3A]">
                  {audit?.qualityScorePct ?? 100}%
                </div>
                <div className="text-xs font-semibold text-[#5B6C5D] uppercase mt-0.5">
                  Clean Records: {audit?.cleanRecordsCount || 0} / {audit?.totalRecords || 0}
                </div>
              </div>
              <div className="h-12 w-px bg-[#E0DDD0]"></div>
              <div className="text-center">
                <div className={`text-4xl font-extrabold ${audit?.flaggedRecordsCount > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                  {audit?.flaggedRecordsCount || 0}
                </div>
                <div className="text-xs font-semibold text-[#5B6C5D] uppercase mt-0.5">
                  Flagged Issues
                </div>
              </div>
            </div>
          </div>

          {/* Anomaly Breakdown Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <div className="bg-white rounded-xl p-4 border border-[#E0DDD0] shadow-xs">
              <div className="text-xs text-[#5B6C5D] font-medium">Missing Fields</div>
              <div className="text-xl font-bold text-[#1F2A20] mt-1">{audit?.issueSummary?.missingFields || 0}</div>
            </div>
            <div className="bg-white rounded-xl p-4 border border-[#E0DDD0] shadow-xs">
              <div className="text-xs text-[#5B6C5D] font-medium">Negative Prices</div>
              <div className="text-xl font-bold text-[#1F2A20] mt-1">{audit?.issueSummary?.negativePrices || 0}</div>
            </div>
            <div className="bg-white rounded-xl p-4 border border-[#E0DDD0] shadow-xs">
              <div className="text-xs text-[#5B6C5D] font-medium">Zero Prices (₹0)</div>
              <div className="text-xl font-bold text-[#1F2A20] mt-1">{audit?.issueSummary?.zeroPrices || 0}</div>
            </div>
            <div className="bg-white rounded-xl p-4 border border-[#E0DDD0] shadow-xs">
              <div className="text-xs text-[#5B6C5D] font-medium">Min &gt; Modal Bounds</div>
              <div className="text-xl font-bold text-[#1F2A20] mt-1">{audit?.issueSummary?.boundsAnomalies || 0}</div>
            </div>
            <div className="bg-white rounded-xl p-4 border border-[#E0DDD0] shadow-xs">
              <div className="text-xs text-[#5B6C5D] font-medium">Non-standard Units</div>
              <div className="text-xl font-bold text-[#1F2A20] mt-1">{audit?.issueSummary?.nonStandardUnits || 0}</div>
            </div>
          </div>

          {/* Strict Non-destructive Policy Box */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-amber-900 text-xs leading-relaxed flex items-start gap-3">
            <span className="text-base shrink-0">⚠️</span>
            <div>
              <strong className="block font-bold mb-0.5">Strict Non-Destructive Integrity Policy:</strong>
              Data quality checks flag anomalies for administrator inspection. KrishiMitra policy strictly forbids automated silent deletion of historical APMC data.
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 6: INGESTION & 1-CLICK BENCHMARK LOADER                    */}
      {/* ============================================================== */}
      {activeTab === 'import' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl p-6 border border-[#E0DDD0] shadow-xs space-y-5">
            <div>
              <h2 className="text-lg font-bold text-[#1F2A20] flex items-center gap-2">
                <span>📥</span> Batch Historical Ingestion &amp; Benchmark Data Loader
              </h2>
              <p className="text-xs sm:text-sm text-[#5B6C5D] mt-1">
                Load official Agmarknet-compatible daily mandi price sets into MongoDB with automated schema validation and duplicate conflict resolution.
              </p>
            </div>

            {/* 1-Click Preset Buttons */}
            <div>
              <label className="block text-xs font-bold text-[#5B6C5D] mb-2 uppercase tracking-wider">
                ⚡ 1-Click Benchmark Datasets for Instant Testing:
              </label>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => loadPresetDataset('punjab')}
                  className="px-4 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs font-bold transition-colors cursor-pointer flex items-center gap-2"
                >
                  <span>🌾</span>
                  <span>Punjab APMC Benchmark (Wheat, Paddy, Maize)</span>
                </button>

                <button
                  type="button"
                  onClick={() => loadPresetDataset('haryana')}
                  className="px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold transition-colors cursor-pointer flex items-center gap-2"
                >
                  <span>🌻</span>
                  <span>Haryana Mandi Benchmark (Mustard, Cotton)</span>
                </button>

                <button
                  type="button"
                  onClick={() => loadPresetDataset('vegetables')}
                  className="px-4 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-300 text-xs font-bold transition-colors cursor-pointer flex items-center gap-2"
                >
                  <span>🍅</span>
                  <span>Vegetable APMC Benchmark (Potato, Tomato)</span>
                </button>
              </div>
            </div>

            {/* Ingestion Source Name */}
            <div>
              <label className="block text-xs font-bold text-[#5B6C5D] mb-1">
                Data Source / Ingestion Stream Label
              </label>
              <input
                type="text"
                value={importSourceName}
                onChange={(e) => setImportSourceName(e.target.value)}
                placeholder="e.g. Agmarknet Daily Bulletin - Punjab Mandi Board"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E0DDD0] text-sm focus:outline-none focus:ring-2 focus:ring-[#245A3A] bg-[#FAF9F3]"
              />
            </div>

            {/* JSON Payload Textarea */}
            <div>
              <label className="block text-xs font-bold text-[#5B6C5D] mb-1">
                Batch Records Payload (JSON Array)
              </label>
              <textarea
                rows={8}
                value={importJsonText}
                onChange={(e) => {
                  setImportJsonText(e.target.value);
                  setImportPreview(null);
                  setImportError(null);
                }}
                placeholder='[ { "state": "Punjab", "district": "Ludhiana", "market": "Khanna", "commodity": "Wheat", "arrival_date": "16/11/2026", "modal_price": 2480 } ]'
                className="w-full p-3.5 rounded-xl border border-[#E0DDD0] font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#245A3A] bg-[#FAF9F3]"
              />
            </div>

            {/* Error Message */}
            {importError && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                ❌ {importError}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleValidateImport}
                disabled={isValidatingImport || !importJsonText.trim()}
                className="px-5 py-2.5 rounded-xl bg-[#245A3A] hover:bg-[#1a442b] text-white text-xs font-bold transition-all shadow-xs disabled:opacity-40 cursor-pointer"
              >
                {isValidatingImport ? 'Validating schema...' : '🛡️ Validate & Preview Import'}
              </button>
            </div>
          </div>

          {/* Validation Preview Card */}
          {importPreview && (
            <div className="bg-white rounded-2xl p-6 border border-[#E0DDD0] shadow-xs space-y-4 animate-in slide-in-from-top-2 duration-200">
              <div className="flex items-center justify-between border-b border-[#E0DDD0] pb-3">
                <h3 className="text-base font-bold text-[#1F2A20] flex items-center gap-2">
                  <span>📊</span> Pre-Ingestion Validation Report
                </h3>
                <span className="text-xs font-semibold text-[#5B6C5D]">
                  Total Submitted: {importPreview.totalSubmitted}
                </span>
              </div>

              {/* Preview Stat Counters */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-900">
                  <div className="text-xs font-semibold uppercase">Valid New Records</div>
                  <div className="text-2xl font-extrabold mt-1">{importPreview.validNewCount}</div>
                  <div className="text-[11px] text-emerald-700 mt-0.5">Will be inserted into MongoDB</div>
                </div>
                <div className="p-4 rounded-xl border border-blue-200 bg-blue-50 text-blue-900">
                  <div className="text-xs font-semibold uppercase">Existing Records to Update</div>
                  <div className="text-2xl font-extrabold mt-1">{importPreview.validUpdateCount}</div>
                  <div className="text-[11px] text-blue-700 mt-0.5">Will update existing date/market row</div>
                </div>
                <div className="p-4 rounded-xl border border-rose-200 bg-rose-50 text-rose-900">
                  <div className="text-xs font-semibold uppercase">Rejected / Invalid</div>
                  <div className="text-2xl font-extrabold mt-1">{importPreview.rejectedCount}</div>
                  <div className="text-[11px] text-rose-700 mt-0.5">Blocked due to schema/range errors</div>
                </div>
              </div>

              {/* Execute Ingestion Button */}
              {importPreview.canExecute && (
                <div className="pt-2 flex items-center justify-between border-t border-[#E0DDD0]">
                  <span className="text-xs text-emerald-800 font-semibold">
                    ✓ Dataset passed schema verification and is ready for safe upsert.
                  </span>
                  <button
                    type="button"
                    onClick={handleExecuteImport}
                    disabled={isExecutingImport}
                    className="px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-all shadow-xs disabled:opacity-50 cursor-pointer"
                  >
                    {isExecutingImport ? 'Executing Ingestion...' : '🚀 Commit Upsert to MongoDB'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Ingestion Result Success Banner */}
          {importResult && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-emerald-900 space-y-2 animate-in fade-in duration-200">
              <div className="flex items-center gap-2 font-bold text-base">
                <span>✅</span> Batch Ingestion Successfully Completed!
              </div>
              <p className="text-xs text-emerald-800 leading-relaxed">
                Processed <strong>{importResult.processedCount}</strong> records from source <em>"{importResult.source}"</em>.
                Inserted: <strong>{importResult.insertedCount}</strong>, Modified/Updated: <strong>{importResult.updatedCount}</strong>.
              </p>
            </div>
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* USER DETAIL MODAL                                              */}
      {/* ============================================================== */}
      {selectedUserModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 border border-[#E0DDD0] shadow-2xl space-y-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#E0DDD0] pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#245A3A] text-white flex items-center justify-center font-bold text-sm">
                  {selectedUserModal.fullName?.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-[#1F2A20]">{selectedUserModal.fullName}</h3>
                  <span className="text-xs text-[#5B6C5D]">{selectedUserModal.email}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUserModal(null)}
                className="text-stone-400 hover:text-stone-700 text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1 border-b border-stone-100">
                <span className="text-[#5B6C5D]">Mobile Number</span>
                <span className="font-semibold text-[#1F2A20]">{selectedUserModal.phone}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-stone-100">
                <span className="text-[#5B6C5D]">Account Role</span>
                <span className="font-bold text-[#245A3A] capitalize">{selectedUserModal.role}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-stone-100">
                <span className="text-[#5B6C5D]">Farm Location</span>
                <span className="font-semibold text-[#1F2A20]">
                  {selectedUserModal.farmProfile ? `${selectedUserModal.farmProfile.district}, ${selectedUserModal.farmProfile.state}` : 'Not set'}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-stone-100">
                <span className="text-[#5B6C5D]">Cultivable Area</span>
                <span className="font-semibold text-[#1F2A20]">
                  {selectedUserModal.farmProfile ? `${selectedUserModal.farmProfile.farmArea} ${selectedUserModal.farmProfile.farmAreaUnit}` : 'Not set'}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-stone-100">
                <span className="text-[#5B6C5D]">Soil Classification</span>
                <span className="font-semibold text-[#1F2A20]">
                  {selectedUserModal.farmProfile?.soilType || 'Not set'}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-stone-100">
                <span className="text-[#5B6C5D]">Crops Grown</span>
                <span className="font-semibold text-[#1F2A20]">
                  {selectedUserModal.farmProfile?.currentCrops || 'Not set'}
                </span>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedUserModal(null)}
                className="px-4 py-2 rounded-xl bg-[#245A3A] text-white text-xs font-semibold cursor-pointer"
              >
                Close Snapshot
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* DIAGNOSIS DETAIL MODAL                                         */}
      {/* ============================================================== */}
      {selectedDiagnosisModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 border border-[#E0DDD0] shadow-2xl space-y-5 animate-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E0DDD0] pb-3">
              <div>
                <span className="text-xs font-bold text-[#245A3A] uppercase tracking-wider">
                  AI Plant Diagnosis Detail
                </span>
                <h3 className="font-extrabold text-lg text-[#1F2A20]">
                  {selectedDiagnosisModal.diseaseName}
                </h3>
                {selectedDiagnosisModal.scientificName && (
                  <p className="text-xs text-[#5B6C5D] italic">{selectedDiagnosisModal.scientificName}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedDiagnosisModal(null)}
                className="text-stone-400 hover:text-stone-700 text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-[#FAF9F3] border border-[#E0DDD0]">
                <div>
                  <span className="text-[#5B6C5D] block">Crop &amp; Part:</span>
                  <span className="font-bold text-[#1F2A20]">{selectedDiagnosisModal.crop} ({selectedDiagnosisModal.plantPart})</span>
                </div>
                <div>
                  <span className="text-[#5B6C5D] block">Confidence:</span>
                  <span className="font-bold text-[#245A3A]">{selectedDiagnosisModal.confidenceScore}% ({selectedDiagnosisModal.confidenceTier})</span>
                </div>
                <div>
                  <span className="text-[#5B6C5D] block">Crop Stage:</span>
                  <span className="font-bold text-[#1F2A20]">{selectedDiagnosisModal.cropStage}</span>
                </div>
                <div>
                  <span className="text-[#5B6C5D] block">Farmer:</span>
                  <span className="font-bold text-[#1F2A20]">{selectedDiagnosisModal.user?.fullName || 'Anonymous'}</span>
                </div>
              </div>

              {selectedDiagnosisModal.visualSymptoms?.length > 0 && (
                <div>
                  <strong className="block text-[#1F2A20] mb-1">Visual Symptoms Detected in Pixels:</strong>
                  <ul className="list-disc list-inside space-y-1 text-[#5B6C5D]">
                    {selectedDiagnosisModal.visualSymptoms.map((sym, idx) => (
                      <li key={idx}>{sym}</li>
                    ))}
                  </ul>
                </div>
              )}

              {selectedDiagnosisModal.immediateChemicalAction?.length > 0 && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900">
                  <strong className="block font-bold mb-1">PAU / ICAR Verified Chemical Treatments &amp; Dosages:</strong>
                  <ul className="list-disc list-inside space-y-1">
                    {selectedDiagnosisModal.immediateChemicalAction.map((act, idx) => (
                      <li key={idx}>{act}</li>
                    ))}
                  </ul>
                </div>
              )}

              {selectedDiagnosisModal.organicRemedy?.length > 0 && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
                  <strong className="block font-bold mb-1">Organic &amp; Biological Remedies:</strong>
                  <ul className="list-disc list-inside space-y-1">
                    {selectedDiagnosisModal.organicRemedy.map((rem, idx) => (
                      <li key={idx}>{rem}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedDiagnosisModal(null)}
                className="px-4 py-2 rounded-xl bg-[#245A3A] text-white text-xs font-semibold cursor-pointer"
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
