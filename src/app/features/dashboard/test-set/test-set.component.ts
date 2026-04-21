import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

interface SetCard {
  title: string;
  desc: string;
  count: number;
  pct: number;
  tag: 'Smoke' | 'Regression' | 'Sanity' | 'Sprint';
}

@Component({
  selector: 'app-test-set',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './test-set.component.html',
  styleUrls: ['./test-set.component.scss']
})
export class TestSetComponent {
  readonly sets: SetCard[] = [
    { title: 'Smoke • Release 4.2',     desc: 'Critical paths verified pre-deploy',     count: 24, pct: 92, tag: 'Smoke' },
    { title: 'Regression • Auth Suite', desc: 'Full coverage for authentication APIs', count: 67, pct: 78, tag: 'Regression' },
    { title: 'Sanity • Checkout',       desc: 'Quick validation of cart & payment',    count: 18, pct: 88, tag: 'Sanity' },
    { title: 'Sprint • Q2 W3',          desc: 'Stories shipped this sprint',           count: 31, pct: 60, tag: 'Sprint' }
  ];

  tagBadge(tag: SetCard['tag']): string {
    switch (tag) {
      case 'Smoke':      return 'badge-info';
      case 'Regression': return 'badge-warning';
      case 'Sanity':     return 'badge-success';
      case 'Sprint':     return 'badge-muted';
    }
  }
}
