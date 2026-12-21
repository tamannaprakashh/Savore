import { useEffect, useMemo, useRef, useState } from 'react';
import Chart from 'chart.js/auto';
import { ArrowLeft, Delete, Lock, LogOut } from 'lucide-react';
import {
  CATEGORY_REVENUE,
  DISHES,
  FLOOR_TABLES,
  PEAK_HOURS,
  REVENUE_TRENDS,
} from '../data/restaurantData';
import { Reservation, RevenuePeriod } from '../types';
import { MaisonMonogram } from '../components/MaisonMonogram';

// Default Executive Staff Portal passcode for portfolio demonstration
const DEMO_PASSCODE = '2026';

interface AdminPortalProps {
  reservations: Reservation[];
  onExit: () => void;
}

export function AdminPortal({ reservations, onExit }: AdminPortalProps) {
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [period, setPeriod] = useState<RevenuePeriod>('7D');

  const trendCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const donutCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const barCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const trendChartRef = useRef<Chart | null>(null);
  const donutChartRef = useRef<Chart | null>(null);
  const barChartRef = useRef<Chart | null>(null);

  const submitPin = (candidate: string) => {
    if (candidate === DEMO_PASSCODE) {
      setUnlocked(true);
      setPinError('');
      setPin('');
    } else {
      setPinError('Invalid passcode. Please try again.');
      setPin('');
    }
  };

  const handleDigit = (digit: string) => {
    if (pin.length >= 4) return;
    const next = pin + digit;
    setPin(next);
    setPinError('');
    if (next.length === 4) {
      window.setTimeout(() => submitPin(next), 140);
    }
  };

  // Support physical keyboard entry on the PIN gate
  useEffect(() => {
    if (unlocked) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        setPin((prev) => prev.slice(0, -1));
      } else if (e.key === 'Enter' && pin.length === 4) {
        submitPin(pin);
      } else if (e.key === 'Escape') {
        onExit();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Render Chart.js Revenue Trend Area Chart
  useEffect(() => {
    if (!unlocked || !trendCanvasRef.current) return;
    const ctx = trendCanvasRef.current.getContext('2d');
    if (!ctx) return;

    trendChartRef.current?.destroy();
    const dataset = REVENUE_TRENDS[period];

    const grad = ctx.createLinearGradient(0, 0, 0, 260);
    grad.addColorStop(0, 'rgba(214, 178, 112, 0.34)');
    grad.addColorStop(1, 'rgba(214, 178, 112, 0.0)');

    trendChartRef.current = new Chart(ctx, {
      type: 'line',
      data: {
        labels: dataset.labels,
        datasets: [
          {
            label: 'Revenue (USD)',
            data: dataset.revenue,
            borderColor: '#D6B270',
            borderWidth: 2,
            backgroundColor: grad,
            fill: true,
            tension: 0.36,
            pointBackgroundColor: '#0B0908',
            pointBorderColor: '#F3E2BE',
            pointBorderWidth: 2,
            pointRadius: 4,
            pointHoverRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0B0908',
            borderColor: 'rgba(214,178,112,0.45)',
            borderWidth: 1,
            titleColor: '#D6B270',
            bodyColor: '#F7F2E8',
            titleFont: { family: 'Tenor Sans, sans-serif' },
            bodyFont: { family: 'Tenor Sans, sans-serif' },
            callbacks: {
              label: (item) => `$${Number(item.raw).toLocaleString()}`,
            },
          },
        },
        scales: {
          x: {
            grid: { color: 'rgba(247,242,232,0.05)' },
            ticks: { color: '#BFB5A4', font: { family: 'Tenor Sans, sans-serif', size: 11 } },
          },
          y: {
            grid: { color: 'rgba(247,242,232,0.05)' },
            ticks: {
              color: '#BFB5A4',
              font: { family: 'Tenor Sans, sans-serif', size: 11 },
              callback: (v) => `$${Number(v) / 1000}k`,
            },
          },
        },
      },
    });

    return () => {
      trendChartRef.current?.destroy();
    };
  }, [unlocked, period]);

  // Render Donut & Peak Hours charts once unlocked
  useEffect(() => {
    if (!unlocked) return;

    if (donutCanvasRef.current) {
      donutChartRef.current?.destroy();
      donutChartRef.current = new Chart(donutCanvasRef.current, {
        type: 'doughnut',
        data: {
          labels: CATEGORY_REVENUE.labels,
          datasets: [
            {
              data: CATEGORY_REVENUE.values,
              backgroundColor: ['#D6B270', '#F3E2BE', '#9A6B2F', '#6E5028', '#3F342A'],
              borderColor: '#16120F',
              borderWidth: 2,
              hoverOffset: 6,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '64%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: { color: '#BFB5A4', boxWidth: 10, padding: 14, font: { family: 'Tenor Sans, sans-serif', size: 11 } },
            },
            tooltip: {
              backgroundColor: '#0B0908',
              borderColor: 'rgba(214,178,112,0.4)',
              borderWidth: 1,
              bodyColor: '#F7F2E8',
              bodyFont: { family: 'Tenor Sans, sans-serif' },
              callbacks: { label: (ctx) => `${ctx.label}: ${ctx.raw}%` },
            },
          },
        },
      });
    }

    if (barCanvasRef.current) {
      barChartRef.current?.destroy();
      barChartRef.current = new Chart(barCanvasRef.current, {
        type: 'bar',
        data: {
          labels: PEAK_HOURS.labels,
          datasets: [
            {
              label: 'Covers',
              data: PEAK_HOURS.covers,
              backgroundColor: PEAK_HOURS.covers.map((c) =>
                c >= 50 ? '#D6B270' : '#6E5028'
              ),
              borderRadius: 1,
              barPercentage: 0.68,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#0B0908',
              borderColor: 'rgba(214,178,112,0.4)',
              borderWidth: 1,
              bodyColor: '#F7F2E8',
              bodyFont: { family: 'Tenor Sans, sans-serif' },
              callbacks: { label: (ctx) => `${ctx.raw} guests` },
            },
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { color: '#BFB5A4', font: { family: 'Tenor Sans, sans-serif', size: 11 } },
            },
            y: {
              grid: { color: 'rgba(247,242,232,0.05)' },
              ticks: { color: '#BFB5A4', font: { family: 'Tenor Sans, sans-serif', size: 11 } },
            },
          },
        },
      });
    }

    return () => {
      donutChartRef.current?.destroy();
      barChartRef.current?.destroy();
    };
  }, [unlocked]);

  const topDishes = useMemo(
    () => [...DISHES].sort((a, b) => b.ordersThisMonth - a.ordersThisMonth).slice(0, 6),
    []
  );

  const liveStats = useMemo(() => {
    const liveBookings = reservations.filter((r) => r.isLiveBooking);
    const liveRevenueBoost = liveBookings.reduce((sum, r) => sum + r.estimatedSpend, 0);
    const liveCoversBoost = liveBookings.reduce((sum, r) => sum + r.partySize, 0);
    const pendingCount = reservations.filter(
      (r) => r.status === 'Pending' || r.status === 'Confirmed'
    ).length;

    const totalRevenue = 27490 + liveRevenueBoost;
    const totalCovers = 138 + liveCoversBoost;

    return {
      todayRevenue: totalRevenue,
      totalCovers,
      occupancy: Math.min(98, 86 + liveBookings.length * 2),
      avgSpend: Math.round(totalRevenue / totalCovers),
      pendingReservations: pendingCount,
    };
  }, [reservations]);

  // Passcode Lock Screen
  if (!unlocked) {
    return (
      <div className="min-h-screen bg-[#0B0908] flex flex-col items-center justify-center p-6 relative z-10">
        <button
          type="button"
          onClick={onExit}
          className="fixed top-6 left-6 inline-flex items-center gap-2 font-label text-[10px] text-[#BFB5A4] hover:text-[#F3E2BE] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 stroke-[1.4]" />
          <span>Return to Savoré</span>
        </button>

        <div className="relative w-full max-w-sm glass-surface border border-[#D6B270]/28 p-8 sm:p-10 space-y-8 shadow-2xl modal-enter">
          <div className="editorial-bracket top-2.5 left-2.5 border-t border-l" aria-hidden="true" />
          <div className="editorial-bracket bottom-2.5 right-2.5 border-b border-r" aria-hidden="true" />

          <div className="text-center space-y-3">
            <div className="flex justify-center pb-1">
              <MaisonMonogram size="md" />
            </div>
            <div className="inline-flex items-center gap-1.5 text-[#D6B270]">
              <Lock className="w-3.5 h-3.5 stroke-[1.4]" />
              <p className="font-label text-[10px]">Staff Portal</p>
            </div>
            <h1 className="font-display text-3xl tracking-[0.22em] text-[#F7F2E8]">
              SAVORÉ
            </h1>
            <p className="text-xs text-[#BFB5A4]">
              Enter 4-digit passcode to open read-only analytics.
            </p>
          </div>

          {/* PIN Dots */}
          <div className="flex items-center justify-center gap-4">
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className={`w-3 h-3 rounded-full border transition-all ${
                  i < pin.length
                    ? 'bg-[#D6B270] border-[#F3E2BE] scale-110'
                    : 'bg-transparent border-[#D6B270]/35'
                }`}
              />
            ))}
          </div>

          {pinError && (
            <p className="text-xs text-rose-400 text-center -mt-3">{pinError}</p>
          )}

          {/* Tactile Keypad */}
          <div className="grid grid-cols-3 gap-3">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleDigit(digit)}
                className="h-12 bg-[#0B0908]/80 border border-[#D6B270]/22 text-base tabular-nums text-[#F7F2E8] hover:border-[#D6B270] hover:text-[#F3E2BE] transition-colors cursor-pointer"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setPin('')}
              className="h-12 bg-[#0B0908]/80 border border-[#D6B270]/16 font-label text-[9px] text-[#BFB5A4] hover:text-[#F7F2E8] cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => handleDigit('0')}
              className="h-12 bg-[#0B0908]/80 border border-[#D6B270]/22 text-base tabular-nums text-[#F7F2E8] hover:border-[#D6B270] hover:text-[#F3E2BE] transition-colors cursor-pointer"
            >
              0
            </button>
            <button
              type="button"
              onClick={() => setPin((prev) => prev.slice(0, -1))}
              aria-label="Delete digit"
              className="h-12 bg-[#0B0908]/80 border border-[#D6B270]/16 flex items-center justify-center text-[#BFB5A4] hover:text-[#F7F2E8] cursor-pointer"
            >
              <Delete className="w-4 h-4 stroke-[1.4]" />
            </button>
          </div>

          <p className="font-label text-[9px] text-[#BFB5A4]/75 text-center tabular-nums">
            Demo Passcode: 2026
          </p>
        </div>
      </div>
    );
  }

  // Unlocked Executive Read-Only Dashboard
  return (
    <div className="min-h-screen bg-[#0B0908]/95 text-[#F7F2E8] relative z-10">
      {/* Dashboard Header */}
      <header className="sticky top-0 z-30 bg-[#0B0908]/88 backdrop-blur-xl border-b border-[#D6B270]/20">
        <div className="max-w-[1440px] mx-auto px-6 sm:px-10 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <MaisonMonogram size="sm" />
            <div className="flex items-center gap-2.5 text-sm truncate">
              <span className="font-display text-lg tracking-[0.22em] text-[#F7F2E8]">
                SAVORÉ
              </span>
              <span className="text-[#D6B270]/50" aria-hidden="true">·</span>
              <span className="font-label text-[10px] text-[#D6B270] truncate">
                Executive Analytics (Read-Only)
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setUnlocked(false);
              onExit();
            }}
            className="btn-editorial-outline inline-flex items-center gap-2 px-4 py-2 text-[10px] cursor-pointer whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5 stroke-[1.4]" />
            <span>Lock Dashboard</span>
          </button>
        </div>
      </header>

      <main className="max-w-[1440px] mx-auto px-6 sm:px-10 py-10 space-y-10">
        {/* KPI Strip */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { label: "Today's Revenue", value: `$${liveStats.todayRevenue.toLocaleString()}`, note: REVENUE_TRENDS[period].summary },
            { label: 'Total Covers', value: String(liveStats.totalCovers), note: 'Guests served today' },
            { label: 'Table Occupancy', value: `${liveStats.occupancy}%`, note: 'Evening service peak' },
            { label: 'Avg Spend / Guest', value: `$${liveStats.avgSpend}`, note: 'Incl. pairings & bar' },
            { label: 'Active Reservations', value: String(liveStats.pendingReservations), note: 'Confirmed & pending' },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="glass-surface border border-[#D6B270]/18 p-5 space-y-2"
            >
              <p className="font-label text-[9px] text-[#BFB5A4]">{kpi.label}</p>
              <p className="font-heading text-2xl sm:text-3xl font-normal text-[#F7F2E8] tabular-nums">
                {kpi.value}
              </p>
              <p className="text-[11px] text-[#D6B270]">{kpi.note}</p>
            </div>
          ))}
        </section>

        {/* Primary Charts Row */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Revenue Trend Area Chart */}
          <div className="lg:col-span-8 glass-surface border border-[#D6B270]/18 p-6 flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-heading text-2xl font-normal text-[#F7F2E8]">
                  Revenue <span className="italic text-[#F3E2BE]">Trajectory</span>
                </h2>
                <p className="text-xs text-[#BFB5A4]">
                  Dining salon &amp; Tasting Menu revenue · {REVENUE_TRENDS[period].summary}
                </p>
              </div>
              <div className="inline-flex p-1 bg-[#0B0908]/80 border border-[#D6B270]/18">
                {(
                  [
                    ['7D', '7 Days'],
                    ['30D', '30 Days'],
                    ['12M', '12 Months'],
                  ] as [RevenuePeriod, string][]
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPeriod(id)}
                    className={`font-label px-3 py-1.5 text-[10px] transition-colors cursor-pointer whitespace-nowrap ${
                      period === id
                        ? 'bg-[#D6B270] text-[#0B0908]'
                        : 'text-[#BFB5A4] hover:text-[#F7F2E8]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="h-[260px] w-full">
              <canvas ref={trendCanvasRef} />
            </div>
          </div>

          {/* Revenue by Category Donut */}
          <div className="lg:col-span-4 glass-surface border border-[#D6B270]/18 p-6 flex flex-col gap-5">
            <div>
              <h2 className="font-heading text-2xl font-normal text-[#F7F2E8]">
                Revenue <span className="italic text-[#F3E2BE]">Mix</span>
              </h2>
              <p className="text-xs text-[#BFB5A4]">Share by culinary category</p>
            </div>
            <div className="h-[260px] w-full">
              <canvas ref={donutCanvasRef} />
            </div>
          </div>
        </section>

        {/* Peak Hours + Live Floor Status */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Peak Dining Hours Bar Chart */}
          <div className="lg:col-span-5 glass-surface border border-[#D6B270]/18 p-6 flex flex-col gap-5">
            <div>
              <h2 className="font-heading text-2xl font-normal text-[#F7F2E8]">
                Peak Dining <span className="italic text-[#F3E2BE]">Hours</span>
              </h2>
              <p className="text-xs text-[#BFB5A4]">Covers by seating window (gold marks peak rush)</p>
            </div>
            <div className="h-[250px] w-full">
              <canvas ref={barCanvasRef} />
            </div>
          </div>

          {/* Visual Mini-Table Status Grid */}
          <div className="lg:col-span-7 glass-surface border border-[#D6B270]/18 p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-heading text-2xl font-normal text-[#F7F2E8]">
                  Live Floor <span className="italic text-[#F3E2BE]">Status</span>
                </h2>
                <p className="text-xs text-[#BFB5A4]">12 active tables across 4 dining zones</p>
              </div>
              <div className="flex items-center gap-4 text-[11px] text-[#BFB5A4]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-[#9A6B2F]/35 border border-[#F3E2BE]/60" />
                  Available
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-[#D6B270]/30 border border-[#D6B270]" />
                  Reserved
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-[#2A221C] border border-[#F7F2E8]/25" />
                  Occupied
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {FLOOR_TABLES.map((t) => {
                const style =
                  t.status === 'Available'
                    ? 'bg-[#9A6B2F]/18 border-[#F3E2BE]/35'
                    : t.status === 'Reserved'
                      ? 'bg-[#D6B270]/14 border-[#D6B270]/55'
                      : 'bg-[#0B0908]/75 border-[#F7F2E8]/14';

                const labelColor =
                  t.status === 'Available'
                    ? 'text-[#F3E2BE]'
                    : t.status === 'Reserved'
                      ? 'text-[#D6B270]'
                      : 'text-[#BFB5A4]';

                return (
                  <div key={t.id} className={`p-3 border ${style} space-y-1`}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#F7F2E8]">{t.label}</span>
                      <span className="text-[11px] text-[#BFB5A4] tabular-nums">{t.seats}p</span>
                    </div>
                    <p className={`text-[11px] ${labelColor}`}>{t.status}</p>
                    <p className="text-[11px] text-[#F7F2E8]/85 truncate">{t.guestOrNote}</p>
                    <p className="text-[10px] text-[#BFB5A4] truncate">{t.timeInfo}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Live Reservations Feed + Top Dishes Leaderboard */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Live Reservations Table */}
          <div className="lg:col-span-7 glass-surface border border-[#D6B270]/18 p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-heading text-2xl font-normal text-[#F7F2E8]">
                  Live Reservations &amp; <span className="italic text-[#F3E2BE]">Guest Activity</span>
                </h2>
                <p className="text-xs text-[#BFB5A4]">
                  Includes real-time bookings submitted via the public reservation page.
                </p>
              </div>
              <span className="font-label text-[10px] text-[#D6B270] tabular-nums shrink-0">
                {reservations.length} records
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#D6B270]/20 text-[#BFB5A4]">
                    <th className="py-3 pr-4 font-normal font-label text-[9px]">Reference</th>
                    <th className="py-3 pr-4 font-normal font-label text-[9px]">Guest</th>
                    <th className="py-3 pr-4 font-normal font-label text-[9px]">Schedule</th>
                    <th className="py-3 pr-4 font-normal font-label text-[9px]">Zone</th>
                    <th className="py-3 pr-4 font-normal font-label text-[9px] text-right">Party</th>
                    <th className="py-3 font-normal font-label text-[9px] text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F7F2E8]/8">
                  {reservations.map((r) => (
                    <tr key={r.id} className="hover:bg-[#F7F2E8]/[0.03]">
                      <td className="py-3 pr-4 text-[#D6B270] tabular-nums whitespace-nowrap">
                        {r.reference}
                        {r.isLiveBooking && (
                          <span className="block text-[10px] text-[#F3E2BE]">
                            Live Web Booking
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-[#F7F2E8] whitespace-nowrap">
                        {r.guestName}
                      </td>
                      <td className="py-3 pr-4 text-[#BFB5A4] tabular-nums whitespace-nowrap">
                        {r.date} · {r.time}
                      </td>
                      <td className="py-3 pr-4 text-[#BFB5A4] whitespace-nowrap">
                        {r.seating}
                      </td>
                      <td className="py-3 pr-4 text-right text-[#F7F2E8] tabular-nums">
                        {r.partySize}
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        <span
                          className={
                            r.status === 'Confirmed'
                              ? 'text-[#F3E2BE]'
                              : r.status === 'Seated'
                                ? 'text-[#D6B270]'
                                : r.status === 'Pending'
                                  ? 'text-[#C8964A]'
                                  : 'text-[#BFB5A4]'
                          }
                        >
                          {r.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Top Performing Dishes Leaderboard */}
          <div className="lg:col-span-5 glass-surface border border-[#D6B270]/18 p-6 space-y-4">
            <div>
              <h2 className="font-heading text-2xl font-normal text-[#F7F2E8]">
                Top Performing <span className="italic text-[#F3E2BE]">Dishes</span>
              </h2>
              <p className="text-xs text-[#BFB5A4]">Monthly order volume (read-only ranking)</p>
            </div>

            <div className="divide-y divide-[#F7F2E8]/8">
              {topDishes.map((dish, idx) => {
                const maxOrders = topDishes[0].ordersThisMonth;
                const widthPct = Math.round((dish.ordersThisMonth / maxOrders) * 100);
                return (
                  <div key={dish.id} className="py-3.5 space-y-2">
                    <div className="flex items-baseline justify-between gap-4 text-xs">
                      <div className="flex items-baseline gap-3 min-w-0">
                        <span className="font-heading italic text-sm text-[#D6B270] tabular-nums">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="text-[#F7F2E8] truncate">
                          {dish.name}
                        </span>
                      </div>
                      <span className="text-[#BFB5A4] tabular-nums shrink-0">
                        {dish.ordersThisMonth} orders
                      </span>
                    </div>
                    <div className="h-1 bg-[#0B0908] w-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#9A6B2F] via-[#D6B270] to-[#F3E2BE]"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
