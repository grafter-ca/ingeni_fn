import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  MessageCircle,
  Phone,
  Loader2,
  BarChart3,
  Store,
  X,
  Package,
  RefreshCw,
  Search,
  Calendar,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { fetchVendorTrafficStats } from '../../services/admin-analytics.service';
import type { TrafficStat } from '../../types/admin';
import { useAuthState } from '../../context/AuthContext';

interface TrafficAnalyticsCardProps {
  vendorId: string;
  vendorName?: string;
  productTitlesById?: Record<string, string>;
  vendorNamesById?: Record<string, string>;
}

interface NormalizedStat {
  id: string;
  actionType: 'whatsapp' | 'call' | string;
  count: number;
  productId: string | null;
  vendorId: string | null;
  createdAt: string | null;
}

const CHART_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];

function stripLocalPrefix(value: unknown): string | null {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const cleaned = String(value).trim().replace(/^local-/i, '').trim();
  return cleaned.length > 0 ? cleaned : null;
}

function extractCount(raw: any): number {
  if (typeof raw?.count === 'number' && Number.isFinite(raw.count)) {
    return Math.max(0, raw.count);
  }
  if (typeof raw?.count?.id === 'number' && Number.isFinite(raw.count.id)) {
    return Math.max(0, raw.count.id);
  }
  if (typeof raw?._count?.id === 'number' && Number.isFinite(raw._count.id)) {
    return Math.max(0, raw._count.id);
  }
  return 1;
}

function formatClickTimestamp(rawDate: string | null): string {
  if (!rawDate) return 'No timestamp recorded';
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return rawDate;
  return parsed.toLocaleString([], {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function normalizeStatsPayload(payload: any): NormalizedStat[] {
  const list = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.stats)
        ? payload.stats
        : [];

  return list
    .filter((item: any) => item && typeof item === 'object')
    .map((item: any, idx: number) => ({
      id: String(item.id ?? `stat-${idx}`),
      actionType: String(item.actionType ?? 'unknown').toLowerCase(),
      count: extractCount(item),
      productId: stripLocalPrefix(item.productId),
      vendorId: item.vendorId ? String(item.vendorId).trim() : null,
      createdAt: item.createdAt ? String(item.createdAt) : null,
    }));
}

export const TrafficAnalyticsCard: React.FC<TrafficAnalyticsCardProps> = ({
  vendorId,
  vendorName,
  productTitlesById = {},
  vendorNamesById = {},
}) => {
  const { isLoading: isAuthLoading, user } = useAuthState();
  const [stats, setStats] = useState<NormalizedStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestSeqRef = useRef(0);

  // Modal State for Clicks Breakdown
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'call' | 'whatsapp'>('whatsapp');
  const [modalSearch, setModalSearch] = useState('');

  const resolveVendorLabel = useCallback(
    (rowVendorId: string | null) => {
      if (rowVendorId && vendorNamesById[rowVendorId]) {
        return vendorNamesById[rowVendorId];
      }
      if (vendorName && (!rowVendorId || rowVendorId === vendorId)) {
        return vendorName;
      }
      return rowVendorId ? `Vendor ${rowVendorId}` : 'Unknown Vendor';
    },
    [vendorId, vendorName, vendorNamesById],
  );

  const resolveProductLabel = useCallback(
    (rowProductId: string | null) => {
      if (!rowProductId) return 'Storefront / No Product ID';
      return productTitlesById[rowProductId] || rowProductId;
    },
    [productTitlesById],
  );

  const loadStats = useCallback(
    async (isCancelled?: () => boolean) => {
      const requestId = ++requestSeqRef.current;
      const isStale = () =>
        Boolean(isCancelled?.()) || requestId !== requestSeqRef.current;

      if (!vendorId) {
        if (!isStale()) {
          setStats([]);
          setError('Missing vendor identifier.');
          setLoading(false);
        }
        return;
      }

      try {
        if (!isStale()) {
          setLoading(true);
          setError(null);
        }

        const rawData = await fetchVendorTrafficStats(vendorId);
        const normalized = normalizeStatsPayload(rawData as TrafficStat[] | any);

        if (!isStale()) {
          setStats(normalized);
        }
      } catch (err: any) {
        if (!isStale()) {
          setStats([]);
          setError(err?.message || 'Error loading traffic analytics');
        }
      } finally {
        if (!isStale()) {
          setLoading(false);
        }
      }
    },
    [vendorId],
  );

  useEffect(() => {
    if (isAuthLoading) return;
    if (!user) {
      requestSeqRef.current += 1;
      setLoading(false);
      return;
    }

    let cancelled = false;
    void loadStats(() => cancelled);

    return () => {
      cancelled = true;
    };
  }, [isAuthLoading, user, loadStats]);

  useEffect(() => {
    if (!isModalOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsModalOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen]);

  const { whatsappCount, callCount, totalClicks, whatsappPercent, callPercent } =
    useMemo(() => {
      const wa = stats
        .filter((s) => s.actionType === 'whatsapp')
        .reduce((acc, curr) => acc + curr.count, 0);

      const calls = stats
        .filter((s) => s.actionType === 'call')
        .reduce((acc, curr) => acc + curr.count, 0);

      const total = wa + calls;
      const waPct = total > 0 ? Math.round((wa / total) * 100) : 0;
      const callPct = total > 0 ? Math.max(0, 100 - waPct) : 0;

      return {
        whatsappCount: wa,
        callCount: calls,
        totalClicks: total,
        whatsappPercent: waPct,
        callPercent: callPct,
      };
    }, [stats]);

  const chartData = useMemo(() => {
    const sourceBreakdown = stats.reduce<
      Record<
        string,
        {
          fullLabel: string;
          whatsapp: number;
          call: number;
          total: number;
          items: NormalizedStat[];
        }
      >
    >((acc, curr) => {
      const rawLabel = curr.productId
        ? resolveProductLabel(curr.productId)
        : resolveVendorLabel(curr.vendorId);

      const groupKey =
        rawLabel.length > 18 ? `${rawLabel.slice(0, 18)}…` : rawLabel;

      if (!acc[groupKey]) {
        acc[groupKey] = {
          fullLabel: rawLabel,
          whatsapp: 0,
          call: 0,
          total: 0,
          items: [],
        };
      }

      if (curr.actionType === 'whatsapp') {
        acc[groupKey].whatsapp += curr.count;
      } else if (curr.actionType === 'call') {
        acc[groupKey].call += curr.count;
      }

      acc[groupKey].total += curr.count;
      acc[groupKey].items.push(curr);
      return acc;
    }, {});

    return Object.entries(sourceBreakdown)
      .map(([name, data], idx) => ({
        name,
        fullLabel: data.fullLabel,
        clicks: data.total,
        whatsapp: data.whatsapp,
        call: data.call,
        items: data.items,
        color: CHART_COLORS[idx % CHART_COLORS.length],
      }))
      .sort((a, b) => b.clicks - a.clicks);
  }, [stats, resolveProductLabel, resolveVendorLabel]);

  const modalFilteredStats = useMemo(() => {
    const rawQ = modalSearch.trim().toLowerCase();
    const strippedQ = stripLocalPrefix(rawQ)?.toLowerCase() || '';

    return stats
      .filter((s) => {
        if (s.actionType !== modalType) return false;
        if (!rawQ) return true;

        const productLabel = resolveProductLabel(s.productId).toLowerCase();
        const vendorLabel = resolveVendorLabel(s.vendorId).toLowerCase();
        const dateLabel = formatClickTimestamp(s.createdAt).toLowerCase();

        return (
          s.id.toLowerCase().includes(rawQ) ||
          productLabel.includes(rawQ) ||
          (s.productId || '').toLowerCase().includes(rawQ) ||
          (strippedQ && (s.productId || '').toLowerCase().includes(strippedQ)) ||
          vendorLabel.includes(rawQ) ||
          (s.vendorId || '').toLowerCase().includes(rawQ) ||
          dateLabel.includes(rawQ)
        );
      })
      .sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return timeB - timeA;
      });
  }, [stats, modalType, modalSearch, resolveProductLabel, resolveVendorLabel]);

  const modalTotalClicks = useMemo(
    () => modalFilteredStats.reduce((sum, item) => sum + item.count, 0),
    [modalFilteredStats],
  );

  const openModalFor = (type: 'call' | 'whatsapp') => {
    setModalType(type);
    setModalSearch('');
    setIsModalOpen(true);
  };

  if (isAuthLoading || loading) {
    return (
      <section className="bg-white dark:bg-[#0a0a0a] border border-zinc-200 dark:border-white/5 rounded-2xl p-6 flex flex-col items-center justify-center min-h-56 gap-2 shadow-sm">
        <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
        <span className="text-[11px] font-mono text-zinc-500 uppercase tracking-wider">
          Loading engagement metrics...
        </span>
      </section>
    );
  }

  if (error) {
    return (
      <section className="bg-white dark:bg-[#0a0a0a] border border-red-500/20 rounded-2xl p-5 space-y-3 shadow-sm">
        <section className="text-red-500 text-xs font-medium">
          Failed to load traffic analytics: {error}
        </section>
        <button
          type="button"
          onClick={() => void loadStats()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-semibold transition cursor-pointer"
        >
          <RefreshCw size={13} />
          Retry
        </button>
      </section>
    );
  }

  return (
    <section className="bg-white dark:bg-[#0a0a0a] border border-zinc-200 dark:border-white/5 rounded-2xl p-4 sm:p-5 shadow-sm space-y-6">
      {/* Header */}
      <section className="flex items-center justify-between gap-2">
        <section>
          <h4 className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
            Traffic &amp; Conversion
          </h4>
          <h3 className="text-xs sm:text-sm font-semibold text-zinc-900 dark:text-white mt-0.5">
            {vendorName ? `${vendorName} Engagement` : 'Store Interactions'}
          </h3>
        </section>
        <section className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void loadStats()}
            title="Refresh analytics"
            className="w-8 h-8 rounded-xl bg-zinc-100 dark:bg-white/5 text-zinc-500 hover:text-zinc-900 dark:hover:text-white flex items-center justify-center transition cursor-pointer"
          >
            <RefreshCw size={14} />
          </button>
          <section className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <BarChart3 size={16} />
          </section>
        </section>
      </section>

      {/* Total Metric Overview */}
      <section className="p-3.5 rounded-xl bg-zinc-50 dark:bg-[#121212] border border-zinc-100 dark:border-white/5 flex items-baseline justify-between gap-3">
        <section className="space-y-0.5 pr-2">
          <span className="text-[10px] uppercase text-zinc-400 block">
            Total Interactions
          </span>
          <span className="text-xs text-zinc-600 dark:text-zinc-300">
            Customer interactions tracked from database records
          </span>
        </section>
        <span className="text-xl font-mono font-bold text-zinc-900 dark:text-white shrink-0">
          {totalClicks.toLocaleString()}
        </span>
      </section>

      {/* Recharts Breakdown Chart */}
      <section className="space-y-3 pt-1">
        <section className="flex justify-between items-center text-xs">
          <span className="font-semibold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider text-[10px]">
            Product &amp; Reference Breakdown
          </span>
        </section>

        <section className="h-48 sm:h-52 w-full bg-zinc-50/50 dark:bg-[#121212]/50 border border-zinc-100 dark:border-white/5 rounded-2xl p-2 sm:p-3">
          {chartData.length === 0 ? (
            <section className="h-full flex items-center justify-center text-xs font-mono text-zinc-500">
              No interaction records yet for this scope.
            </section>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 15, right: 10, left: -25, bottom: 0 }}
              >
                <XAxis
                  dataKey="name"
                  stroke="#71717a"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="#71717a"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <section className="bg-zinc-900 border border-white/10 rounded-xl p-3 text-xs shadow-xl space-y-1.5 text-white max-w-xs">
                          <p className="font-bold text-sm text-zinc-100 border-b border-white/10 pb-1">
                            {data.fullLabel}
                          </p>
                          <section className="flex gap-3 text-[11px] text-zinc-300">
                            <span className="text-emerald-400">
                              WhatsApp: <b>{data.whatsapp}</b>
                            </span>
                            <span className="text-blue-400">
                              Calls: <b>{data.call}</b>
                            </span>
                          </section>
                        </section>
                      );
                    }
                    return null;
                  }}
                  cursor={{ fill: 'rgba(255, 255, 255, 0.03)' }}
                />
                <Bar dataKey="clicks" radius={[6, 6, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </section>

        {/* Detailed Cards for Each Breakdown Source */}
        {chartData.length > 0 && (
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {chartData.map((item) => (
              <section
                key={item.fullLabel}
                className="p-3.5 rounded-xl border border-zinc-200 dark:border-white/5 bg-zinc-50 dark:bg-[#121212] space-y-2"
              >
                <section className="flex items-center justify-between gap-2">
                  <section className="flex items-center gap-2.5 overflow-hidden pr-2">
                    <section
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-white font-semibold text-xs shadow-sm shrink-0"
                      style={{ backgroundColor: item.color }}
                    >
                      <Store size={14} />
                    </section>
                    <span className="text-xs font-bold text-zinc-900 dark:text-white truncate">
                      {item.fullLabel}
                    </span>
                  </section>
                  <span className="text-xs font-black text-zinc-700 dark:text-zinc-300 shrink-0">
                    {item.clicks} clicks
                  </span>
                </section>
                <section className="flex gap-3 text-[11px] text-zinc-500 dark:text-zinc-400 pl-9">
                  <span className="text-emerald-600 dark:text-emerald-400">
                    WhatsApp: {item.whatsapp}
                  </span>
                  <span className="text-blue-600 dark:text-blue-400">
                    Calls: {item.call}
                  </span>
                </section>
              </section>
            ))}
          </section>
        )}
      </section>

      <hr className="border-zinc-100 dark:border-white/5" />

      {/* Action Type Proportion Bar */}
      <section className="space-y-2">
        <section className="flex justify-between text-[11px] text-zinc-500">
          <span className="flex items-center gap-1.5 text-emerald-500 font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            WhatsApp ({whatsappPercent}%)
          </span>
          <span className="flex items-center gap-1.5 text-blue-500 font-medium">
            Calls ({callPercent}%)
            <span className="w-2 h-2 rounded-full bg-blue-500" />
          </span>
        </section>
        <section className="w-full h-2.5 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden flex">
          <section
            className="bg-emerald-500 transition-all duration-500"
            style={{ width: `${whatsappPercent}%` }}
          />
          <section
            className="bg-blue-500 transition-all duration-500"
            style={{ width: `${callPercent}%` }}
          />
        </section>
      </section>

      {/* Action Breakdown Grid (Clickable Cards to Open Modal) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <button
          type="button"
          onClick={() => openModalFor('whatsapp')}
          className="flex items-center justify-between p-3.5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 cursor-pointer hover:bg-emerald-500/10 transition-colors group text-left"
        >
          <section className="flex items-center gap-3">
            <section className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <MessageCircle size={16} />
            </section>
            <section>
              <span className="text-[10px] uppercase text-emerald-600 dark:text-emerald-400 block group-hover:underline font-semibold">
                WhatsApp Clicks
              </span>
              <span className="text-sm font-bold text-zinc-900 dark:text-white">
                {whatsappCount} total
              </span>
            </section>
          </section>
          <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium opacity-0 group-hover:opacity-100 transition-opacity">
            View details →
          </span>
        </button>

        <button
          type="button"
          onClick={() => openModalFor('call')}
          className="flex items-center justify-between p-3.5 rounded-xl border border-blue-500/20 bg-blue-500/5 cursor-pointer hover:bg-blue-500/10 transition-colors group text-left"
        >
          <section className="flex items-center gap-3">
            <section className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Phone size={16} />
            </section>
            <section>
              <span className="text-[10px] uppercase text-blue-600 dark:text-blue-400 block group-hover:underline font-semibold">
                Call Clicks
              </span>
              <span className="text-sm font-bold text-zinc-900 dark:text-white">
                {callCount} total
              </span>
            </section>
          </section>
          <span className="text-xs text-blue-600 dark:text-blue-400 font-medium opacity-0 group-hover:opacity-100 transition-opacity">
            View details →
          </span>
        </button>
      </section>

      {/* Real Database Records Modal */}
      {isModalOpen && (
        <section
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto"
        >
          <section
            className="fixed inset-0"
            onClick={() => setIsModalOpen(false)}
          />

          <section className="relative z-10 bg-white dark:bg-[#121212] border border-zinc-200 dark:border-white/10 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <section className="flex items-center justify-between px-5 py-4 border-b border-zinc-100 dark:border-white/5">
              <section className="flex items-center gap-2.5">
                <section
                  className={`w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0 ${
                    modalType === 'whatsapp' ? 'bg-emerald-500' : 'bg-blue-500'
                  }`}
                >
                  {modalType === 'whatsapp' ? (
                    <MessageCircle size={16} />
                  ) : (
                    <Phone size={16} />
                  )}
                </section>
                <section>
                  <h3 className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-white uppercase tracking-wider">
                    {modalType === 'whatsapp'
                      ? 'WhatsApp Click Audit Log'
                      : 'Call Click Audit Log'}
                  </h3>
                  <p className="text-[11px] text-zinc-500">
                    {modalFilteredStats.length} record(s) ·{' '}
                    <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                      {modalTotalClicks} total click(s)
                    </span>
                  </p>
                </section>
              </section>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Close modal"
                className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 flex items-center justify-center hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors shrink-0 cursor-pointer"
              >
                <X size={16} />
              </button>
            </section>

            {/* Modal Search */}
            <section className="px-4 sm:px-5 pt-3.5">
              <section className="relative">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
                />
                <input
                  type="text"
                  value={modalSearch}
                  onChange={(e) => setModalSearch(e.target.value)}
                  placeholder="Filter by productId, vendorId, date, or id..."
                  className="w-full bg-zinc-50 dark:bg-[#1a1a1a] border border-zinc-200 dark:border-white/10 rounded-xl py-2 pl-9 pr-3 text-xs text-zinc-900 dark:text-white outline-none focus:border-blue-500/40"
                />
              </section>
            </section>

            {/* Modal Content */}
            <section className="p-4 sm:p-5 max-h-[58vh] overflow-y-auto space-y-3">
              {modalFilteredStats.length === 0 ? (
                <section className="text-center py-10 text-xs text-zinc-400">
                  No tracking log records match your current filter.
                </section>
              ) : (
                modalFilteredStats.map((stat) => {
                  const productLabel = resolveProductLabel(stat.productId);
                  const vendorLabel = resolveVendorLabel(stat.vendorId);
                  const formattedTimestamp = formatClickTimestamp(stat.createdAt);

                  return (
                    <section
                      key={stat.id}
                      className="p-3.5 rounded-xl bg-zinc-50 dark:bg-[#1a1a1a] border border-zinc-200 dark:border-white/5 space-y-2.5"
                    >
                      {/* Product Clicked */}
                      <section className="flex items-start justify-between gap-2 text-xs">
                        <section className="min-w-0">
                          <span className="font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
                            <Package
                              size={13}
                              className={
                                modalType === 'whatsapp'
                                  ? 'text-emerald-500 shrink-0'
                                  : 'text-blue-500 shrink-0'
                              }
                            />
                            <span className="truncate">{productLabel}</span>
                          </span>
                          {stat.productId && (
                            <p className="text-[10px] font-mono text-zinc-500 pl-5 mt-0.5">
                              productId: {stat.productId}
                            </p>
                          )}
                        </section>

                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold shrink-0 ${
                            modalType === 'whatsapp'
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                              : 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
                          }`}
                        >
                          {stat.count} {stat.count === 1 ? 'click' : 'clicks'}
                        </span>
                      </section>

                      {/* Date Clicked & Vendor Info */}
                      <section className="text-[11px] text-zinc-600 dark:text-zinc-300 space-y-1.5 pl-4 border-l-2 border-zinc-300 dark:border-zinc-700">
                        <p className="flex items-center gap-1.5">
                          <Calendar
                            size={12}
                            className="text-zinc-400 shrink-0"
                          />
                          <b className="text-zinc-500 dark:text-zinc-400">
                            Date Clicked (createdAt):
                          </b>
                          <span className="font-medium text-zinc-800 dark:text-zinc-200">
                            {formattedTimestamp}
                          </span>
                        </p>

                        <p className="flex items-start gap-1.5">
                          <Store
                            size={12}
                            className="text-zinc-400 shrink-0 mt-0.5"
                          />
                          <span>
                            <b className="text-zinc-500 dark:text-zinc-400">
                              Vendor:
                            </b>{' '}
                            <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                              {vendorLabel}
                            </span>
                            {stat.vendorId && (
                              <span className="block font-mono text-[10px] text-zinc-500 mt-0.5">
                                vendorId: {stat.vendorId}
                              </span>
                            )}
                          </span>
                        </p>

                        <p className="text-[10px] text-zinc-500">
                          <b>actionType:</b>{' '}
                          <span className="uppercase font-semibold">
                            {stat.actionType}
                          </span>{' '}
                          · <b>id:</b>{' '}
                          <span className="font-mono">{stat.id}</span>
                        </p>
                      </section>
                    </section>
                  );
                })
              )}
            </section>

            {/* Modal Footer */}
            <section className="px-5 py-3.5 bg-zinc-50 dark:bg-[#181818] border-t border-zinc-100 dark:border-white/5 flex justify-end">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
              >
                Close Window
              </button>
            </section>
          </section>
        </section>
      )}
    </section>
  );
};