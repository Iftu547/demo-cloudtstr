import { Component, computed, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { StatCardComponent } from '../../../shared/components/stat-card/stat-card.component';
import { TestCaseService } from '../../../core/services/test-case.service';

type ActivityStatus = 'Passed' | 'Failed' | 'Pending';

interface RecentRow {
  module: string;
  target: string;
  status: ActivityStatus;
  date: Date;
}

@Component({
  selector: 'app-dashboard-home',
  standalone: true,
  imports: [CommonModule, RouterLink, StatCardComponent, DatePipe],
  templateUrl: './dashboard-home.component.html',
  styleUrls: ['./dashboard-home.component.scss']
})
export class DashboardHomeComponent {
  private tcService = inject(TestCaseService);
  readonly stats = this.tcService.stats;

  readonly progress = computed(() => {
    const s = this.stats();
    const denom = s.total || 1;
    return {
      passed: Math.round((s.passed / denom) * 100),
      failed: Math.round((s.failed / denom) * 100),
      pending: Math.round((s.pending / denom) * 100)
    };
  });

  readonly recentActivity = computed<RecentRow[]>(() =>
    [...this.tcService.list()]
      .sort((a, b) => new Date(b.createdDate).getTime() - new Date(a.createdDate).getTime())
      .slice(0, 10)
      .map(tc => ({
        module: tc.module,
        target: `${tc.id} • ${tc.name}`,
        status: (tc.status === 'Passed' ? 'Passed' : tc.status === 'Failed' ? 'Failed' : 'Pending') as ActivityStatus,
        date: new Date(tc.createdDate)
      }))
  );

  readonly updates = [
    { title: 'New automation runner deployed', desc: 'Parallel execution speed improved by 2.4x.', tag: 'Release' },
    { title: 'AI test-step suggestions',       desc: 'Get smart step recommendations as you type.', tag: 'Beta' },
    { title: 'Repository insights',            desc: 'Track coverage drift across modules.',        tag: 'New' }
  ];

  badgeFor(status: string): string {
    switch (status) {
      case 'Passed':  return 'badge-success';
      case 'Failed':  return 'badge-danger';
      case 'Pending': return 'badge-warning';
      default:        return 'badge-muted';
    }
  }
}
