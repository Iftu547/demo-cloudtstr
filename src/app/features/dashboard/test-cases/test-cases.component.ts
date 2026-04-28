import { Component, computed, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TestCaseService } from '../../../core/services/test-case.service';
import { ToastService } from '../../../core/services/toast.service';
import {
  Criticality,
  TestCase,
  TestCaseStatus
} from '../../../shared/models/test-case.model';
import { TestCaseModalComponent } from './test-case-modal/test-case-modal.component';
import { DropdownComponent } from '../../../shared/components/dropdown/dropdown.component';
import { ExecutionService } from '../../../core/services/execution.service';
import { ExecutionPanelComponent } from '../execution-panel/execution-panel.component';

type StatusFilter = 'All' | TestCaseStatus;
type CritFilter = 'All' | Criticality;
type ViewMode = 'grid' | 'list';

@Component({
  selector: 'app-test-cases',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TestCaseModalComponent, DropdownComponent, ExecutionPanelComponent],
  templateUrl: './test-cases.component.html',
  styleUrls: ['./test-cases.component.scss']
})
export class TestCasesComponent {
  private tcService    = inject(TestCaseService);
  private toast        = inject(ToastService);
  private route        = inject(ActivatedRoute);
  readonly execService = inject(ExecutionService);

  /** Set when navigated from module-detail via ?from=module&module=Name */
  readonly breadcrumbModule = signal<string | null>(
    this.route.snapshot.queryParamMap.get('module')
  );

  readonly modalOpen    = signal(false);
  readonly suggestedId  = signal('');
  readonly editCase     = signal<TestCase | null>(null);
  readonly selectedCase = signal<TestCase | null>(null);
  readonly selectedIds  = signal<Set<string>>(new Set());

  readonly searchTerm   = signal('');
  readonly filterStatus = signal<StatusFilter>('All');
  readonly filterCrit   = signal<CritFilter>('All');
  readonly filterType   = signal<string>('All');
  readonly filterOwner  = signal<string>('All');
  readonly filterTag    = signal<string>('All');
  readonly filterEnv    = signal<string>('All');
  readonly viewMode     = signal<ViewMode>('list');

  // ── Mock owner names (deterministic by id hash) ──────────────
  private static readonly OWNERS = ['R. Mehta', 'A. Khan', 'L. Park', 'J. Diaz', 'S. Patel'];
  ownerFor(tc: TestCase): string {
    const seed = tc.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    return TestCasesComponent.OWNERS[seed % TestCasesComponent.OWNERS.length];
  }

  lastRunFor(tc: TestCase): string {
    const seed = tc.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    const opts = ['2h ago', 'yesterday', '3d ago', 'skipped', '—'];
    return opts[seed % opts.length];
  }

  runtimeFor(tc: TestCase): string {
    if (!tc.savedSteps?.length) return '—';
    const seed = tc.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    const mins = String(Math.floor(seed % 3)).padStart(2, '0');
    const secs = String(seed % 60).padStart(2, '0');
    return `${mins}:${secs}`;
  }

  statusKey(status: string): string {
    return status.toLowerCase().replace(/\s+/g, '-');
  }

  typeShort(type: string): string {
    if (!type) return '—';
    const m = type.toLowerCase();
    if (m.includes('auto') || m.includes('functional') || m.includes('regression') ||
        m.includes('smoke') || m.includes('sanity') || m.includes('integration') ||
        m.includes('ui') || m.includes('api')) return 'auto';
    return 'manual';
  }

  toggleSelect(id: string, event: Event): void {
    event.stopPropagation();
    const s = new Set(this.selectedIds());
    s.has(id) ? s.delete(id) : s.add(id);
    this.selectedIds.set(s);
  }

  toggleSelectAll(): void {
    const ids = this.filtered().map(t => t.id);
    const allSel = ids.every(id => this.selectedIds().has(id));
    this.selectedIds.set(allSel ? new Set() : new Set(ids));
  }

  get allSelected(): boolean {
    const f = this.filtered();
    return f.length > 0 && f.every(t => this.selectedIds().has(t.id));
  }

  runSelected(): void {
    const ids = this.selectedIds();
    this.filtered().filter(t => ids.has(t.id)).forEach(t => this.execService.runTestCase(t));
    this.selectedIds.set(new Set());
  }

  readonly statusOptions: StatusFilter[] = ['All', 'Draft', 'Pending', 'In Progress', 'Passed', 'Failed'];
  readonly critOptions: CritFilter[] = ['All', 'Critical', 'High', 'Medium', 'Low'];
  readonly typeOptions = ['All', 'auto', 'manual'];
  readonly ownerOptions = ['All', ...TestCasesComponent.OWNERS];
  readonly tagOptions = ['All', 'erp', 'invoice', 'fx', 'auth', 'api'];
  readonly envOptions = ['All', 'Dev', 'QA', 'Staging', 'UAT', 'Production'];

  readonly all = this.tcService.list;

  // Reset to page 1 whenever any filter changes
  private readonly _resetPage = effect(() => {
    this.searchTerm(); this.filterStatus(); this.filterCrit();
    this.filterType(); this.filterOwner(); this.filterTag(); this.filterEnv();
    this.currentPage.set(1);
  });

  // ── Pagination ──
  readonly pageSize = 15;
  readonly currentPage = signal(1);

  readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filtered().length / this.pageSize))
  );

  readonly pagedList = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filtered().slice(start, start + this.pageSize);
  });

  readonly pageStart = computed(() =>
    this.filtered().length === 0 ? 0 : (this.currentPage() - 1) * this.pageSize + 1
  );

  readonly pageEnd = computed(() =>
    Math.min(this.currentPage() * this.pageSize, this.filtered().length)
  );

  goToPage(p: number): void {
    const clamped = Math.max(1, Math.min(p, this.totalPages()));
    this.currentPage.set(clamped);
  }

  prevPage(): void { this.goToPage(this.currentPage() - 1); }
  nextPage(): void { this.goToPage(this.currentPage() + 1); }

  readonly pageNumbers = computed(() => {
    const total = this.totalPages();
    const cur   = this.currentPage();
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const pages: (number | '...')[] = [1];
    if (cur > 3) pages.push('...');
    for (let i = Math.max(2, cur - 1); i <= Math.min(total - 1, cur + 1); i++) pages.push(i);
    if (cur < total - 2) pages.push('...');
    pages.push(total);
    return pages;
  });

  readonly filtered = computed(() => {
    const q      = this.searchTerm().toLowerCase().trim();
    const status = this.filterStatus();
    const crit   = this.filterCrit();
    const type   = this.filterType();
    const owner  = this.filterOwner();
    const tag    = this.filterTag();
    const env    = this.filterEnv();

    return this.all().filter((t) => {
      const haystack = [t.id, t.name, t.module, t.application, t.product,
        t.businessScenario, ...(t.tags ?? [])].join(' ').toLowerCase();
      const matchQ     = !q || haystack.includes(q);
      const matchS     = status === 'All' || t.status === status;
      const matchC     = crit === 'All' || t.criticality === crit;
      const matchType  = type === 'All' || this.typeShort(t.type) === type;
      const matchOwner = owner === 'All' || this.ownerFor(t) === owner;
      const matchTag   = tag === 'All' || (t.tags ?? []).some(tg => tg.toLowerCase().includes(tag.toLowerCase()));
      const matchEnv   = env === 'All' || t.environment === env;
      return matchQ && matchS && matchC && matchType && matchOwner && matchTag && matchEnv;
    });
  });

  openModal(): void {
    this.editCase.set(null);
    this.suggestedId.set(this.tcService.nextId());
    this.modalOpen.set(true);
  }

  openEditModal(tc: TestCase): void {
    this.editCase.set(tc);
    this.suggestedId.set(tc.id);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    this.modalOpen.set(false);
    this.editCase.set(null);
  }

  selectCase(tc: TestCase): void {
    this.selectedCase.set(tc);
    // Row click = single-select: replace any existing selection with just this row
    this.selectedIds.set(new Set([tc.id]));
  }

  closeDetail(): void {
    this.selectedCase.set(null);
  }

  /** Generate deterministic 20-run history based on case id */
  runHistoryFor(tc: TestCase): Array<'passed' | 'failed' | 'pending'> {
    const seed = tc.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    return Array.from({ length: 20 }, (_, i) => {
      const v = (seed * (i + 1) * 31337) % 100;
      return v < 68 ? 'passed' : v < 85 ? 'failed' : 'pending';
    });
  }

  runHistoryPassPct(tc: TestCase): number {
    const h = this.runHistoryFor(tc);
    return Math.round((h.filter(s => s === 'passed').length / h.length) * 100);
  }

  onSaved(tc: TestCase): void {
    if (this.editCase()) {
      this.tcService.update(tc);
      this.toast.success(`${tc.id} updated successfully`);
    } else {
      this.tcService.add(tc);
      this.toast.success('Test Case Added Successfully');
    }
    this.modalOpen.set(false);
    this.editCase.set(null);
  }

  remove(id: string): void {
    if (!confirm(`Delete ${id}? This cannot be undone.`)) return;
    if (this.selectedCase()?.id === id) this.selectedCase.set(null);
    this.tcService.remove(id);
    this.toast.info(`${id} deleted`);
  }

  removeSelected(): void {
    const ids = this.selectedIds();
    if (!ids.size) return;
    if (!confirm(`Delete ${ids.size} test case${ids.size > 1 ? 's' : ''}? This cannot be undone.`)) return;
    if (this.selectedCase() && ids.has(this.selectedCase()!.id)) this.selectedCase.set(null);
    ids.forEach(id => this.tcService.remove(id));
    this.toast.info(`${ids.size} test case${ids.size > 1 ? 's' : ''} deleted`);
    this.selectedIds.set(new Set());
  }

  onSearchInput(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  setStatusFilter(status: StatusFilter): void { this.filterStatus.set(status); }
  setCritFilter(crit: CritFilter): void { this.filterCrit.set(crit); }
  setTypeFilter(v: string): void { this.filterType.set(v); }
  setOwnerFilter(v: string): void { this.filterOwner.set(v); }
  setTagFilter(v: string): void { this.filterTag.set(v); }
  setEnvFilter(v: string): void { this.filterEnv.set(v); }
  setView(mode: ViewMode): void { this.viewMode.set(mode); }

  exportCases(): void {
    const data = this.filtered().map(t => ({
      id: t.id, name: t.name, status: t.status, type: t.type,
      owner: this.ownerFor(t), env: t.environment
    }));
    const csv = ['ID,Name,Status,Type,Owner,Env',
      ...data.map(r => `${r.id},"${r.name}",${r.status},${r.type},${r.owner},${r.env}`)
    ].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'test-cases.csv';
    a.click();
  }

  runCase(tc: TestCase): void {
    this.execService.runTestCase(tc);
  }

  /** Quick stat counts for the header strip. */
  readonly counts = computed(() => {
    const list = this.all();
    return {
      total: list.length,
      passed: list.filter((t) => t.status === 'Passed').length,
      failed: list.filter((t) => t.status === 'Failed').length,
      pending: list.filter(
        (t) => t.status === 'Pending' || t.status === 'In Progress' || t.status === 'Draft'
      ).length
    };
  });

  /** Two-letter initials for the assignee/author placeholder avatar. */
  initials(text: string): string {
    const t = (text || '').trim();
    if (!t) return '??';
    const parts = t.split(/\s+/);
    return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || t.slice(0, 2).toUpperCase();
  }

  badgeForStatus(status: TestCaseStatus): string {
    switch (status) {
      case 'Passed':      return 'badge-success';
      case 'Failed':      return 'badge-danger';
      case 'In Progress': return 'badge-info';
      case 'Pending':     return 'badge-warning';
      case 'Draft':       return 'badge-muted';
      default:            return 'badge-muted';
    }
  }

  badgeForCriticality(c: Criticality): string {
    switch (c) {
      case 'Critical': return 'badge-danger';
      case 'High':     return 'badge-warning';
      case 'Medium':   return 'badge-info';
      case 'Low':      return 'badge-success';
    }
  }
}
