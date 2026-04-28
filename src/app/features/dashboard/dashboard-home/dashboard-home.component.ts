import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TestCaseService } from '../../../core/services/test-case.service';
import { NgChartsModule } from 'ng2-charts';
import { ChartConfiguration, ChartData } from 'chart.js';

interface ModuleRow {
  name: string;
  passed: number;
  failed: number;
  total: number;
  passedPct: number;
  failedPct: number;
}

interface AutoRow {
  name: string;
  autoPct: number;
  autoCount: number;
  manualCount: number;
}

@Component({
  selector: 'app-dashboard-home',
  standalone: true,
  imports: [CommonModule, RouterLink, NgChartsModule],
  templateUrl: './dashboard-home.component.html',
  styleUrls: ['./dashboard-home.component.scss']
})
export class DashboardHomeComponent {
  private tcService = inject(TestCaseService);

  // ── Live computed stats ──────────────────────────────────────────────────
  readonly stats = this.tcService.stats;

  readonly passRate = computed(() => {
    const s = this.stats();
    return s.total ? Math.round((s.passed / s.total) * 100) : 0;
  });

  readonly automationCoverage = computed(() => {
    const list = this.tcService.list();
    const auto = list.filter(t => t.type === 'Automated' || t.uploadScript).length;
    return list.length ? Math.round((auto / list.length) * 100) : 68;
  });

  readonly moduleSortBy = signal<'count' | 'name'>('count');

  toggleModuleSort(): void {
    this.moduleSortBy.set(this.moduleSortBy() === 'count' ? 'name' : 'count');
  }

  moduleSlug(name: string): string {
    return name.toLowerCase().replace(/\s+/g, '-');
  }

  readonly moduleRows = computed<ModuleRow[]>(() => {
    const list = this.tcService.list();
    const map = new Map<string, { passed: number; failed: number; total: number }>();
    for (const tc of list) {
      const m = tc.module || 'Unknown';
      const entry = map.get(m) ?? { passed: 0, failed: 0, total: 0 };
      entry.total++;
      if (tc.status === 'Passed') entry.passed++;
      else if (tc.status === 'Failed') entry.failed++;
      map.set(m, entry);
    }
    const rows = [...map.entries()]
      .map(([name, v]) => ({
        name, ...v,
        passedPct: v.total ? Math.round((v.passed / v.total) * 100) : 0,
        failedPct: v.total ? Math.round((v.failed / v.total) * 100) : 0,
      }))
      .slice(0, 7);
    return this.moduleSortBy() === 'count'
      ? rows.sort((a, b) => b.total - a.total)
      : rows.sort((a, b) => a.name.localeCompare(b.name));
  });

  readonly moduleBarType = 'bar' as const;

  readonly moduleBarData = computed<ChartData<'bar'>>(() => {
    const rows = this.moduleRows();
    return {
      labels: rows.map(r => r.name),
      datasets: [
        {
          label: 'Passed',
          data: rows.map(r => r.passed),
          backgroundColor: '#16a34a',
          stack: 'a',
          borderSkipped: false,
          borderRadius: 0,
        },
        {
          label: 'Failed',
          data: rows.map(r => r.failed),
          backgroundColor: '#dc2626',
          stack: 'a',
          borderSkipped: false,
          borderRadius: 0,
        },
        {
          label: 'No result',
          data: rows.map(r => Math.max(0, r.total - r.passed - r.failed)),
          backgroundColor: '#e2e8f0',
          stack: 'a',
          borderSkipped: false,
          borderRadius: 3,
        },
      ]
    };
  });

  readonly moduleBarOptions: ChartConfiguration<'bar'>['options'] = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        mode: 'index',
        callbacks: {
          title: (items) => items[0]?.label ?? '',
          label: (ctx) => ` ${ctx.dataset.label}: ${ctx.parsed.x}`,
        }
      }
    },
    scales: {
      x: { stacked: true, display: false, grid: { display: false }, border: { display: false } },
      y: { stacked: true, display: false, grid: { display: false }, border: { display: false } }
    },
    onHover: (_evt, elements, chart) => {
      (chart.canvas as HTMLElement).style.cursor = elements.length ? 'pointer' : 'default';
    },
  };

  readonly autoRows = computed<AutoRow[]>(() => {
    const list = this.tcService.list();
    const map = new Map<string, { auto: number; manual: number }>();
    for (const tc of list) {
      const m = tc.module || 'Unknown';
      const entry = map.get(m) ?? { auto: 0, manual: 0 };
      if (tc.type === 'Automated' || tc.uploadScript) entry.auto++;
      else entry.manual++;
      map.set(m, entry);
    }
    return [...map.entries()]
      .map(([name, v]) => {
        const total = v.auto + v.manual || 1;
        return { name, autoPct: Math.round((v.auto / total) * 100), autoCount: v.auto, manualCount: v.manual };
      })
      .sort((a, b) => b.autoPct - a.autoPct)
      .slice(0, 6);
  });

  readonly openDefects = computed(() => 14);

  // ── Static seed data ─────────────────────────────────────────────────────
  readonly releaseTag = 'Release R-42 · staging';
  readonly healthTag  = 'healthy';

  readonly kpis = [
    { label: 'EXECUTIONS TODAY', value: '592', delta: '+12%', deltaPos: true,  suffix: 'vs yesterday' },
    { label: 'PASS RATE',        value: '82.4%', delta: '+3.4%', deltaPos: true,  suffix: 'wk-over-wk' },
    { label: 'AVG RUNTIME',      value: '4m 12s', delta: '8%',   deltaPos: true,  suffix: 'faster' },
  ];

  // ── Chart: Line — 30-day execution volume ────────────────────────────────
  readonly lineType = 'line' as const;
  readonly lineData: ChartData<'line'> = {
    labels: Array.from({ length: 30 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - (29 - i));
      return `${d.getDate()}/${d.getMonth() + 1}`;
    }),
    datasets: [{
      data: [18,22,15,28,35,20,45,38,52,40,60,55,48,62,58,72,65,80,70,85,75,90,82,78,88,95,85,92,88,96],
      borderColor: '#001cad',
      backgroundColor: 'rgba(0,28,173,0.08)',
      fill: true,
      tension: 0.4,
      pointRadius: 0,
      pointHoverRadius: 4,
      borderWidth: 2,
    }]
  };
  readonly lineOptions: ChartConfiguration<'line'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: { mode: 'index', intersect: false } },
    scales: {
      x: { grid: { display: false }, ticks: { maxTicksLimit: 8, font: { size: 10 }, color: '#94a3b8' } },
      y: { grid: { color: 'rgba(0,0,0,0.05)' }, ticks: { font: { size: 10 }, color: '#94a3b8' }, beginAtZero: true }
    }
  };

  // ── Chart: Doughnut — pass rate ──────────────────────────────────────────
  readonly doughnutType = 'doughnut' as const;
  readonly doughnutData = computed<ChartData<'doughnut'>>(() => ({
    labels: ['Passed', 'Failed', 'No result', 'Exec error'],
    datasets: [{
      data: [this.stats().passed, this.stats().failed, this.stats().pending, 34],
      backgroundColor: ['#16a34a', '#dc2626', '#94a3b8', '#f59e0b'],
      borderWidth: 0,
      hoverOffset: 4,
    }]
  }));
  readonly doughnutOptions: ChartConfiguration<'doughnut'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '72%',
    plugins: {
      legend: { display: false },
      tooltip: { callbacks: { label: ctx => ` ${ctx.label}: ${ctx.parsed} (${Math.round((ctx.parsed / (ctx.dataset.data as number[]).reduce((a,b)=>a+b,0))*100)}%)` } }
    }
  };

  // ── Chart: Bar — execution results by day ────────────────────────────────
  readonly barType = 'bar' as const;
  readonly barData: ChartData<'bar'> = {
    labels: ['06/02','07/02','13/02','14/02','15/02','16/02','17/02','18/02','19/02'],
    datasets: [
      { label: 'Passed',    data: [52,73,228,82,115,145,152,391,87],  backgroundColor: '#16a34a', stack: 'a' },
      { label: 'Failed',    data: [10,8,22,15,18,20,25,30,12],         backgroundColor: '#dc2626', stack: 'a' },
      { label: 'No result', data: [5,4,10,8,6,9,12,14,5],              backgroundColor: '#94a3b8', stack: 'a' },
      { label: 'Exec error',data: [2,1,5,3,4,3,6,8,2],                 backgroundColor: '#f59e0b', stack: 'a' },
    ]
  };
  readonly barOptions: ChartConfiguration<'bar'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: { mode: 'index' } },
    scales: {
      x: { stacked: true, grid: { display: false }, ticks: { font: { size: 10 }, color: '#94a3b8' } },
      y: { stacked: true, grid: { color: 'rgba(0,0,0,0.05)' }, ticks: { font: { size: 10 }, color: '#94a3b8' }, beginAtZero: true }
    }
  };

  // ── Sparklines for stat cards ─────────────────────────────────────────────
  readonly sparkType = 'line' as const;
  readonly sparkOptions: ChartConfiguration<'line'>['options'] = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: { enabled: false } },
    scales: { x: { display: false }, y: { display: false } },
    elements: { point: { radius: 0 } },
    animation: false,
  };

  readonly sparkTotal: ChartData<'line'> = {
    labels: ['','','','','','',''],
    datasets: [{ data: [20,24,19,28,32,30,35], borderColor: '#001cad', borderWidth: 1.5, fill: false, tension: 0.4 }]
  };
  readonly sparkCoverage: ChartData<'line'> = {
    labels: ['','','','','','',''],
    datasets: [{ data: [55,58,60,63,65,67,68], borderColor: '#f59e0b', borderWidth: 1.5, fill: false, tension: 0.4 }]
  };
  readonly sparkDefects: ChartData<'line'> = {
    labels: ['','','','','','',''],
    datasets: [{ data: [10,12,11,14,13,15,14], borderColor: '#dc2626', borderWidth: 1.5, fill: false, tension: 0.4 }]
  };
  readonly sparkSuites: ChartData<'line'> = {
    labels: ['','','','','','',''],
    datasets: [{ data: [18,19,19,20,21,21,21], borderColor: '#16a34a', borderWidth: 1.5, fill: false, tension: 0.4 }]
  };

  // Heatmap: 18 weeks × 7 days — wired to real run log
  readonly heatmapData = computed(() => {
    const log = this.tcService.runLog();
    const dayMs = 86_400_000;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const lookup = new Map<string, number>();
    for (const e of log) lookup.set(e.date, e.count);
    const maxCount = Math.max(1, ...log.map(e => e.count));
    const weeks: number[][] = [];
    for (let w = 17; w >= 0; w--) {
      const days: number[] = [];
      for (let d = 6; d >= 0; d--) {
        const date = new Date(today.getTime() - (w * 7 + d) * dayMs);
        const count = lookup.get(date.toISOString().slice(0, 10)) ?? 0;
        const level = count === 0 ? 0
          : count < maxCount * 0.25 ? 1
          : count < maxCount * 0.50 ? 2
          : count < maxCount * 0.75 ? 3 : 4;
        days.push(level);
      }
      weeks.push(days);
    }
    const totalRuns = log.reduce((s, e) => s + e.count, 0);
    const peak = log.reduce(
      (best, e) => e.count > best.count ? e : best,
      { date: '', count: 0 }
    );
    const peakLabel = peak.date
      ? new Date(peak.date + 'T00:00:00').toLocaleDateString('en-GB', {
          weekday: 'short', day: 'numeric', month: 'short'
        }) + ' · ' + peak.count + ' runs'
      : '—';
    return { weeks, totalRuns, peakLabel };
  });

  readonly heatmapWeeks = computed(() => this.heatmapData().weeks);
  readonly heatmapTotal = computed(() => this.heatmapData().totalRuns.toLocaleString());
  readonly heatmapPeak  = computed(() => this.heatmapData().peakLabel);
}
