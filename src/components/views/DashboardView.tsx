import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Building2,
  ClipboardCheck,
  MapPin,
  ShieldCheck,
  UserCheck,
  Users,
  UserX,
  AlertCircle,
  Clock,
} from 'lucide-react';
import type {
  ActiveMenuKey,
  AktivitasLog,
  Lembaga,
  PersonelComputed,
  Wilayah,
} from '../../types/models';

function AnimatedNumber({ value }: { value: number }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const start = performance.now();
    const duration = 650;
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(value * eased));
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [value]);

  return <>{display.toLocaleString('id-ID')}</>;
}

export function DashboardView({
  wilayah,
  lembaga,
  personelList,
  logs,
  onNavigate,
}: {
  wilayah: Wilayah[];
  lembaga: Lembaga[];
  personelList: PersonelComputed[];
  logs: AktivitasLog[];
  onNavigate: (menu: ActiveMenuKey) => void;
}) {
  const stats = useMemo(() => {
    const totalWilayah = wilayah.length;
    const totalLembaga = lembaga.length;
    const totalPengurus = personelList.length;
    const sudahHadir = personelList.filter((p) => p.kehadiran.hadir).length;
    const belumHadir = totalPengurus - sudahHadir;
    const sudahBaiat = personelList.filter((p) => p.baiat.sudahBaiat).length;
    const belumBaiat = totalPengurus - sudahBaiat;
    const amilSyari = personelList.filter((p) => p.status === "AMIL SYAR'I").length;
    const menungguBaiat = personelList.filter((p) => p.status === 'Menunggu Baiat').length;
    const baiatBelumHadir = personelList.filter(
      (p) => p.status === 'Baiat Selesai, Kehadiran Belum Terpenuhi',
    ).length;
    const belumMemenuhi = personelList.filter((p) => p.status === 'Belum Memenuhi Syarat').length;

    const pctHadir = totalPengurus > 0 ? Math.round((sudahHadir / totalPengurus) * 100) : 0;
    const pctBaiat = totalPengurus > 0 ? Math.round((sudahBaiat / totalPengurus) * 100) : 0;
    const pctAmil = totalPengurus > 0 ? Math.round((amilSyari / totalPengurus) * 100) : 0;

    return {
      totalWilayah,
      totalLembaga,
      totalPengurus,
      sudahHadir,
      belumHadir,
      sudahBaiat,
      belumBaiat,
      amilSyari,
      menungguBaiat,
      baiatBelumHadir,
      belumMemenuhi,
      pctHadir,
      pctBaiat,
      pctAmil,
    };
  }, [wilayah, lembaga, personelList]);

  const byWilayahData = useMemo(() => {
    return wilayah.map((w) => {
      const assigned = personelList.filter((p) =>
        p.memberships.some((m) => m.wilayahId === w.id),
      );
      const amil = assigned.filter((p) => p.status === "AMIL SYAR'I").length;
      const belum = assigned.length - amil;
      return {
        kode: w.kode,
        nama: w.nama,
        'Amil Syar\'i': amil,
        'Belum Lengkap': belum,
        total: assigned.length,
      };
    });
  }, [wilayah, personelList]);

  const statusPieData = useMemo(
    () =>
      [
        { name: "AMIL SYAR'I", value: stats.amilSyari, color: '#064E3B' },
        { name: 'Menunggu Baiat', value: stats.menungguBaiat, color: '#D97706' },
        { name: 'Baiat Selesai (Belum Hadir)', value: stats.baiatBelumHadir, color: '#0284C7' },
        { name: 'Belum Memenuhi Syarat', value: stats.belumMemenuhi, color: '#DC2626' },
      ].filter((d) => d.value > 0),
    [stats],
  );

  const kehadiranPie = useMemo(
    () => [
      { name: 'Sudah Hadir', value: stats.sudahHadir, color: '#064E3B' },
      { name: 'Belum Hadir', value: stats.belumHadir, color: '#CBD5E1' },
    ],
    [stats],
  );

  const baiatPie = useMemo(
    () => [
      { name: 'Sudah Baiat', value: stats.sudahBaiat, color: '#B8934A' },
      { name: 'Belum Baiat', value: stats.belumBaiat, color: '#CBD5E1' },
    ],
    [stats],
  );

  const kpiCards = [
    {
      label: 'Total Wilayah',
      value: stats.totalWilayah,
      sub: 'Dusun & Lembaga Khusus',
      icon: MapPin,
      grad: 'bg-gradient-to-br from-[#0F766E] to-[#115E59]',
      nav: 'wilayah' as ActiveMenuKey,
    },
    {
      label: 'Total Lembaga',
      value: stats.totalLembaga,
      sub: 'Masjid, Mushola, TPQ & Yayasan',
      icon: Building2,
      grad: 'bg-gradient-to-br from-[#2563EB] to-[#1D4ED8]',
      nav: 'lembaga' as ActiveMenuKey,
    },
    {
      label: 'Seluruh Pengurus',
      value: stats.totalPengurus,
      sub: 'Personel unik terdata',
      icon: Users,
      grad: 'bg-gradient-to-br from-[#4F46E5] to-[#3730A3]',
      nav: 'pengurus' as ActiveMenuKey,
    },
    {
      label: 'Sudah Hadir',
      value: stats.sudahHadir,
      sub: `${stats.pctHadir}% dari total pengurus`,
      icon: UserCheck,
      grad: 'bg-gradient-to-br from-[#059669] to-[#047857]',
      nav: 'kehadiran' as ActiveMenuKey,
    },
    {
      label: 'Belum Hadir',
      value: stats.belumHadir,
      sub: 'Menunggu konfirmasi hadir',
      icon: UserX,
      grad: 'bg-gradient-to-br from-[#EA580C] to-[#C2410C]',
      nav: 'kehadiran' as ActiveMenuKey,
    },
    {
      label: 'Sudah Baiat',
      value: stats.sudahBaiat,
      sub: `${stats.pctBaiat}% dari total pengurus`,
      icon: ClipboardCheck,
      grad: 'bg-gradient-to-br from-[#B45309] to-[#92400E]',
      nav: 'baiat' as ActiveMenuKey,
    },
    {
      label: 'Belum Baiat',
      value: stats.belumBaiat,
      sub: 'Menunggu prosesi baiat',
      icon: Clock,
      grad: 'bg-gradient-to-br from-[#0284C7] to-[#0369A1]',
      nav: 'baiat' as ActiveMenuKey,
    },
    {
      label: "Total Amil Syar'i",
      value: stats.amilSyari,
      sub: `${stats.pctAmil}% memenuhi kedua syarat`,
      icon: ShieldCheck,
      grad: 'bg-gradient-to-br from-[#064E3B] to-[#022C22]',
      goldRing: true,
      nav: 'amil' as ActiveMenuKey,
    },
    {
      label: 'Belum Memenuhi Syarat',
      value: stats.belumMemenuhi,
      sub: 'Belum hadir & belum baiat',
      icon: AlertCircle,
      grad: 'bg-gradient-to-br from-[#DC2626] to-[#991B1B]',
      nav: 'rekapitulasi' as ActiveMenuKey,
    },
  ];

  return (
    <div className="space-y-3.5">
      {/* Header Banner Ringkas */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 anim-fade-up">
        <div>
          <h2 className="text-xl font-bold text-[#14231C] tracking-tight leading-tight">
            Ringkasan Monitoring Amil Syar&apos;i
          </h2>
          <p className="text-xs text-stone-600 mt-0.5">
            Statistik dinamis per individu pengurus tanpa penghitungan ganda lintas lembaga.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('pengurus')}
            className="px-3.5 py-1.5 text-xs font-medium bg-[#064E3B] text-white rounded-lg hover:bg-[#043927] hover:-translate-y-0.5 active:translate-y-0 transition-all whitespace-nowrap"
          >
            Kelola Data Pengurus
          </button>
          <button
            type="button"
            onClick={() => onNavigate('rekapitulasi')}
            className="px-3.5 py-1.5 text-xs font-medium bg-white border border-stone-300 text-[#14231C] rounded-lg hover:bg-stone-50 hover:-translate-y-0.5 active:translate-y-0 transition-all whitespace-nowrap"
          >
            Lihat Rekapitulasi
          </button>
        </div>
      </div>

      {/* 9 KPI Cards Warna-Warni Ringkas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {kpiCards.map((card, idx) => {
          const Icon = card.icon;
          const staggerClass = `stagger-${Math.min(idx + 1, 9)}`;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigate(card.nav)}
              className={`kpi-interactive anim-fade-up ${staggerClass} text-left rounded-xl px-3.5 py-2.5 text-white shadow-sm flex items-center justify-between gap-3 ${card.grad} ${
                card.goldRing ? 'ring-2 ring-[#D4AF37]/80' : ''
              }`}
            >
              <div className="min-w-0 relative z-10">
                <span className="block text-[11px] font-medium text-white/90 leading-tight truncate">
                  {card.label}
                </span>
                <p className="mt-0.5 text-2xl font-bold tabular-nums tracking-tight leading-none text-white">
                  <AnimatedNumber value={card.value} />
                </p>
                <p className="mt-1 text-[10.5px] text-white/80 tabular-nums leading-tight truncate">
                  {card.sub}
                </p>
              </div>
              <div className="relative z-10 w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                <Icon className={`w-4 h-4 ${card.goldRing ? 'text-[#FDE68A]' : 'text-white'}`} />
              </div>
            </button>
          );
        })}
      </div>

      {/* Charts Row 1: Statistik Amil Syar'i Berdasarkan Wilayah */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 anim-fade-up stagger-5">
        <div className="xl:col-span-8 bg-white border border-stone-200 rounded-xl p-4 hover:shadow-sm transition-shadow">
          <div className="mb-2.5">
            <h3 className="text-sm font-semibold text-[#14231C]">
              Statistik Amil Syar&apos;i Berdasarkan Wilayah
            </h3>
            <p className="text-[11px] text-stone-500 mt-0.5">
              Perbandingan jumlah pengurus berstatus Amil Syar&apos;i dan yang belum lengkap per wilayah.
            </p>
          </div>
          <div className="h-[215px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byWilayahData} margin={{ top: 6, right: 12, left: -16, bottom: 2 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" vertical={false} />
                <XAxis dataKey="kode" tick={{ fontSize: 11, fill: '#44403C' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#44403C' }} />
                <Tooltip
                  formatter={(value: unknown, name: unknown) => [String(value), String(name)]}
                  labelFormatter={(label) => {
                    const found = byWilayahData.find((d) => d.kode === label);
                    return found ? `${found.kode}. ${found.nama}` : String(label);
                  }}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #D6D3D1',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="Amil Syar'i" stackId="a" fill="#064E3B" radius={[0, 0, 0, 0]} />
                <Bar dataKey="Belum Lengkap" stackId="a" fill="#D4AF37" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-4 bg-white border border-stone-200 rounded-xl p-4 flex flex-col">
          <div className="mb-2">
            <h3 className="text-sm font-semibold text-[#14231C]">
              Perbandingan Status Amil Syar&apos;i
            </h3>
            <p className="text-[11px] text-stone-500 mt-0.5">
              Distribusi seluruh pengurus berdasarkan kelengkapan syarat.
            </p>
          </div>
          {statusPieData.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-6 text-stone-500">
              <Users className="w-7 h-7 text-stone-300 mb-2" />
              <p className="text-xs font-medium">Belum ada data pengurus</p>
              <p className="text-[11px] mt-1 max-w-[220px]">
                Tambahkan lembaga dan pengurus untuk melihat grafik perbandingan status.
              </p>
            </div>
          ) : (
            <div className="flex-1 min-h-[215px]">
              <ResponsiveContainer width="100%" height={215}>
                <PieChart>
                  <Pie
                    data={statusPieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="48%"
                    innerRadius={46}
                    outerRadius={74}
                    paddingAngle={2}
                  >
                    {statusPieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '8px', fontSize: '12px' }} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Charts Row 2: Persentase Kehadiran & Baiat + Log Aktivitas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 anim-fade-up stagger-7">
        {/* Persentase Kehadiran */}
        <div className="bg-white border border-stone-200 rounded-xl p-4">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div>
              <h3 className="text-sm font-semibold text-[#14231C]">Persentase Kehadiran</h3>
              <p className="text-[11px] text-stone-500">Progres verifikasi hadir pengurus</p>
            </div>
            <span className="text-xl font-bold text-[#064E3B] tabular-nums">{stats.pctHadir}%</span>
          </div>
          <div className="h-[150px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.totalPengurus > 0 ? kehadiranPie : [{ name: 'Kosong', value: 1, color: '#E7E5E4' }]}
                  dataKey="value"
                  cx="50%"
                  cy="50%"
                  innerRadius={40}
                  outerRadius={60}
                  startAngle={90}
                  endAngle={-270}
                >
                  {(stats.totalPengurus > 0 ? kehadiranPie : [{ name: 'Kosong', value: 1, color: '#E7E5E4' }]).map(
                    (e) => (
                      <Cell key={e.name} fill={e.color} />
                    ),
                  )}
                </Pie>
                {stats.totalPengurus > 0 && <Tooltip />}
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center justify-between text-xs text-stone-600 pt-2 border-t border-stone-100 tabular-nums">
            <span>Hadir: <strong className="text-[#064E3B]">{stats.sudahHadir}</strong></span>
            <span>Belum Hadir: <strong>{stats.belumHadir}</strong></span>
          </div>
        </div>

        {/* Persentase Baiat */}
        <div className="bg-white border border-stone-200 rounded-xl p-4">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div>
              <h3 className="text-sm font-semibold text-[#14231C]">Persentase Pelaksanaan Baiat</h3>
              <p className="text-[11px] text-stone-500">Progres baiat Amil Syar&apos;i</p>
            </div>
            <span className="text-xl font-bold text-[#8C6D2E] tabular-nums">{stats.pctBaiat}%</span>
          </div>
          <div className="h-[150px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.totalPengurus > 0 ? baiatPie : [{ name: 'Kosong', value: 1, color: '#E7E5E4' }]}
                  dataKey="value"
                  cx="50%"
                  cy="50%"
                  innerRadius={40}
                  outerRadius={60}
                  startAngle={90}
                  endAngle={-270}
                >
                  {(stats.totalPengurus > 0 ? baiatPie : [{ name: 'Kosong', value: 1, color: '#E7E5E4' }]).map(
                    (e) => (
                      <Cell key={e.name} fill={e.color} />
                    ),
                  )}
                </Pie>
                {stats.totalPengurus > 0 && <Tooltip />}
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center justify-between text-xs text-stone-600 pt-2 border-t border-stone-100 tabular-nums">
            <span>Sudah Baiat: <strong className="text-[#8C6D2E]">{stats.sudahBaiat}</strong></span>
            <span>Belum Baiat: <strong>{stats.belumBaiat}</strong></span>
          </div>
        </div>

        {/* Aktivitas Terbaru */}
        <div className="bg-white border border-stone-200 rounded-xl p-4 flex flex-col">
          <div className="mb-2">
            <h3 className="text-sm font-semibold text-[#14231C]">Aktivitas Terbaru</h3>
            <p className="text-[11px] text-stone-500">Riwayat perubahan checklist dan data</p>
          </div>
          {logs.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-xs text-stone-500 text-center py-6">
              Belum ada catatan perubahan data.
            </div>
          ) : (
            <div className="space-y-2.5 overflow-y-auto max-h-[190px] pr-1">
              {logs.slice(0, 6).map((log) => (
                <div key={log.id} className="pb-2 border-b border-stone-100 last:border-none last:pb-0">
                  <p className="text-xs text-[#14231C] font-medium leading-snug">{log.detail}</p>
                  <p className="text-[11px] text-stone-500 mt-0.5">
                    {log.aktorNama} · {log.aksi}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
