import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NgChartsModule } from 'ng2-charts';
import { ChartConfiguration, ChartData } from 'chart.js';

interface SubModule {
  name: string;
  total: number;
  passed: number;
  failed: number;
  passedPct: number;
  badge?: number;
}

interface RecentRun {
  id: string;
  suite: string;
  env: string;
  status: 'PASS' | 'FAIL' | 'FLAKY';
  duration: string;
  started: string;
  owner: string;
  ownerInitials: string;
}

interface Defect {
  id: string;
  title: string;
  severity: 'Crit' | 'High' | 'Med' | 'Low';
  subModule: string;
  owner: string;
  ownerInitials: string;
  age: string;
}

@Component({
  selector: 'app-module-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, NgChartsModule],
  templateUrl: './module-detail.component.html',
  styleUrls: ['./module-detail.component.scss']
})
export class ModuleDetailComponent {
  private route = inject(ActivatedRoute);

  readonly moduleName = (this.route.snapshot.paramMap.get('id') ?? 'erp')
    .replace(/-/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase());

  // ── KPIs ──────────────────────────────────────────────────────────────────
  readonly kpis = [
    { label: 'TOTAL CASES',   value: '290',   delta: '+6%',   sub: '+11 this week',  pos: true  },
    { label: 'PASS RATE',     value: '82%',   delta: '+2.4%', sub: '238 passed',      pos: true  },
    { label: 'OPEN DEFECTS',  value: '14',    delta: '+25',   sub: '2 critical',      pos: false },
    { label: 'AUTOMATION',    value: '68%',   delta: '+2.1%', sub: 'coverage',        pos: true  },
    { label: 'AVG RUNTIME',   value: '4m 12s',delta: '+8%',   sub: 'faster',          pos: true  },
  ];

  // ── Execution timeline chart ───────────────────────────────────────────────
  readonly timelineType = 'bar' as const;
  readonly timelineData: ChartData<'bar'> = {
    labels: ['1','2','4','5','6','7','8','9','10','11','12','13','14','15','16','17','18'],
    datasets: [
      { label: 'Passed',    data: [37,76,82,52,60,68,79,74,74,78,104,128,127,126,128,330,117], backgroundColor: '#16a34a', stack: 's' },
      { label: 'Failed',    data: [8, 12,10,8, 9, 7, 11,8, 9, 10,14, 18, 16, 15, 14, 42, 15],  backgroundColor: '#dc2626', stack: 's' },
      { label: 'No result', data: [4, 6, 5, 4, 5, 4, 5, 4, 5, 5, 7,  9,  8,  7,  8,  20, 6],   backgroundColor: '#94a3b8', stack: 's' },
      { label: 'Error',     data: [2, 3, 2, 2, 2, 2, 3, 2, 2, 2, 3,  4,  3,  3,  3,  8,  3],   backgroundColor: '#f59e0b', stack: 's' },
    ]
  };
  readonly timelineOptions: ChartConfiguration<'bar'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { mode: 'index' }
    },
    scales: {
      x: { stacked: true, grid: { display: false }, ticks: { font: { size: 10 }, color: '#94a3b8' } },
      y: { stacked: true, grid: { color: 'rgba(0,0,0,0.05)' }, ticks: { font: { size: 10 }, color: '#94a3b8' }, beginAtZero: true }
    }
  };

  readonly trendBadges = [
    { label: 'Pass trending up',       color: 'green' },
    { label: '2 regressions · Mar 14', color: 'red'   },
    { label: '1 flaky suite',          color: 'yellow' },
  ];

  // ── Automation vs Manual breakdown ────────────────────────────────────────
  readonly autoBreakdown = [
    { label: 'Automation', cases: 196, passed: 172, failed: 22, noResult: 2, total: 196 },
    { label: 'Manual',     cases: 104, passed: 66,  failed: 30, noResult: 8, total: 104 },
    { label: 'Blocked',    cases: 2,   passed: 0,   failed: 2,  noResult: 0, total: 2   },
  ];

  passedPct(row: typeof this.autoBreakdown[0]): number {
    return row.total ? Math.round((row.passed / row.total) * 100) : 0;
  }
  failedPct(row: typeof this.autoBreakdown[0]): number {
    return row.total ? Math.round((row.failed / row.total) * 100) : 0;
  }

  // ── Sub-modules grid ──────────────────────────────────────────────────────
  readonly subModules: SubModule[] = [
    { name: 'Invoice posting',    total: 48, passed: 28, failed: 20, passedPct: 58, badge: 3 },
    { name: 'Purchase orders',    total: 36, passed: 28, failed: 8,  passedPct: 78, badge: 2 },
    { name: 'Vendor master',      total: 22, passed: 15, failed: 7,  passedPct: 68, badge: 1 },
    { name: 'GL entries',         total: 30, passed: 21, failed: 9,  passedPct: 70, badge: 4 },
    { name: 'Bank reconciliation',total: 12, passed: 7,  failed: 5,  passedPct: 58, badge: 2 },
    { name: 'Currency',           total: 12, passed: 12, failed: 0,  passedPct: 35           },
    { name: 'Tax calculation',    total: 28, passed: 20, failed: 8,  passedPct: 71, badge: 2 },
    { name: 'Period close',       total: 4,  passed: 2,  failed: 2,  passedPct: 50           },
  ];

  gridView = true;
  toggleView(): void { this.gridView = !this.gridView; }

  // ── Recent runs ───────────────────────────────────────────────────────────
  readonly recentRuns: RecentRun[] = [
    { id: 'EX-2214', suite: 'Invoice posting · regression', env: 'staging', status: 'FAIL',  duration: '06:42', started: '2m ago',  owner: 'R. Mehta', ownerInitials: 'RM' },
    { id: 'EX-2213', suite: 'Vendor master · smoke',        env: 'staging', status: 'PASS',  duration: '81:18', started: '18m ago', owner: 'L. Park',  ownerInitials: 'LP' },
    { id: 'EX-2212', suite: 'GL entries · full',            env: 'qa',      status: 'PASS',  duration: '12:84', started: '54m ago', owner: 'A. Khan',  ownerInitials: 'AK' },
    { id: 'EX-2211', suite: 'Period close · e2e',           env: 'staging', status: 'FLAKY', duration: '22:16', started: '1h ago',  owner: 'J. Diaz',  ownerInitials: 'JD' },
    { id: 'EX-2210', suite: 'Tax calculation · regression', env: 'qa',      status: 'PASS',  duration: '04:32', started: '2h ago',  owner: 'R. Mehta', ownerInitials: 'RM' },
    { id: 'EX-2209', suite: 'Bank reconciliation · smoke',  env: 'staging', status: 'FAIL',  duration: '02:08', started: '3h ago',  owner: 'L. Park',  ownerInitials: 'LP' },
  ];

  // ── Open defects ──────────────────────────────────────────────────────────
  readonly defects: Defect[] = [
    { id: 'D-2041', title: 'Rounding error on multi-currency invoices', severity: 'Crit', subModule: 'Invoice posting',    owner: 'R. Mehta', ownerInitials: 'RM', age: '2d'  },
    { id: 'D-2039', title: 'PO approval email not triggered',           severity: 'High', subModule: 'Purchase orders',    owner: 'A. Khan',  ownerInitials: 'AK', age: '4d'  },
    { id: 'D-2032', title: 'Tax config override ignored',               severity: 'High', subModule: 'Tax calculation',    owner: 'L. Park',  ownerInitials: 'LP', age: '1w'  },
    { id: 'D-2028', title: 'Period-close lock race condition',          severity: 'Crit', subModule: 'Period close',       owner: 'J. Diaz',  ownerInitials: 'JD', age: '1w'  },
    { id: 'D-2021', title: 'GL entry FX rate stale',                   severity: 'Med',  subModule: 'GL entries',         owner: 'R. Mehta', ownerInitials: 'RM', age: '2w'  },
  ];
}
