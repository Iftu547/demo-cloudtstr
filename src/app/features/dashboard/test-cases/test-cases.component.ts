import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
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
  imports: [CommonModule, FormsModule, DatePipe, TestCaseModalComponent, DropdownComponent, ExecutionPanelComponent],
  templateUrl: './test-cases.component.html',
  styleUrls: ['./test-cases.component.scss']
})
export class TestCasesComponent {
  private tcService = inject(TestCaseService);
  private toast = inject(ToastService);
  readonly execService = inject(ExecutionService);

  readonly modalOpen = signal(false);
  readonly suggestedId = signal('');
  readonly editCase = signal<TestCase | null>(null);

  readonly searchTerm = signal('');
  readonly filterStatus = signal<StatusFilter>('All');
  readonly filterCrit = signal<CritFilter>('All');
  readonly viewMode = signal<ViewMode>('grid');

  readonly statusOptions: StatusFilter[] = ['All', 'Draft', 'Pending', 'In Progress', 'Passed', 'Failed'];
  readonly critOptions: CritFilter[] = ['All', 'Critical', 'High', 'Medium', 'Low'];

  readonly all = this.tcService.list;

  readonly filtered = computed(() => {
    const q = this.searchTerm().toLowerCase().trim();
    const status = this.filterStatus();
    const crit = this.filterCrit();
    return this.all().filter((t) => {
      const haystack = [
        t.id, t.name, t.module, t.application, t.product,
        t.businessScenario, ...(t.tags ?? [])
      ].join(' ').toLowerCase();

      const matchQ = !q || haystack.includes(q);
      const matchS = status === 'All' || t.status === status;
      const matchC = crit === 'All' || t.criticality === crit;
      return matchQ && matchS && matchC;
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
    this.tcService.remove(id);
    this.toast.info(`${id} removed`);
  }

  onSearchInput(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  setStatusFilter(status: StatusFilter): void { this.filterStatus.set(status); }
  setCritFilter(crit: CritFilter): void { this.filterCrit.set(crit); }
  setView(mode: ViewMode): void { this.viewMode.set(mode); }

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
