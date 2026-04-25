import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CdkDragDrop, DragDropModule, moveItemInArray, transferArrayItem } from '@angular/cdk/drag-drop';
import { TestCaseService } from '../../../core/services/test-case.service';
import { TestSetService, TestSet } from '../../../core/services/test-set.service';
import { TestCase } from '../../../shared/models/test-case.model';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-test-set',
  standalone: true,
  imports: [CommonModule, FormsModule, DragDropModule],
  templateUrl: './test-set.component.html',
  styleUrls: ['./test-set.component.scss']
})
export class TestSetComponent {
  private tcService  = inject(TestCaseService);
  private tsService  = inject(TestSetService);
  private toast      = inject(ToastService);

  // ── All test cases (left panel source) ────────────────────────────────────
  readonly allCases  = this.tcService.list;

  // ── Test sets list ────────────────────────────────────────────────────────
  readonly sets      = this.tsService.list;

  // ── Active set being edited ───────────────────────────────────────────────
  readonly activeSetId  = signal<string | null>(null);
  readonly canvasIds    = signal<string[]>([]);     // ordered IDs on canvas

  readonly activeSet = computed(() =>
    this.sets().find(s => s.id === this.activeSetId()) ?? null
  );

  // Canvas items resolved from IDs
  readonly canvasCases = computed(() => {
    const ids = this.canvasIds();
    const map = new Map(this.allCases().map(c => [c.id, c]));
    return ids.map(id => map.get(id)).filter((c): c is TestCase => !!c);
  });

  // Left panel — cases NOT already on canvas
  readonly availableCases = computed(() => {
    const used = new Set(this.canvasIds());
    const q    = this.searchQ().toLowerCase();
    return this.allCases().filter(c =>
      !used.has(c.id) && (!q || (c.name + c.module + c.id).toLowerCase().includes(q))
    );
  });

  readonly searchQ = signal('');

  // ── New set form ──────────────────────────────────────────────────────────
  readonly showNewForm  = signal(false);
  readonly newSetName   = signal('');
  readonly newSetDesc   = signal('');

  // ── Open / select a set ───────────────────────────────────────────────────
  openSet(set: TestSet): void {
    this.activeSetId.set(set.id);
    this.canvasIds.set([...set.caseIds]);
  }

  closeSet(): void {
    this.activeSetId.set(null);
    this.canvasIds.set([]);
  }

  // ── Create new set ────────────────────────────────────────────────────────
  createSet(): void {
    const name = this.newSetName().trim();
    if (!name) return;
    const set: TestSet = {
      id: this.tsService.nextId(),
      name,
      description: this.newSetDesc().trim(),
      createdDate: new Date().toISOString(),
      caseIds: []
    };
    this.tsService.add(set);
    this.toast.success(`Test Set "${name}" created`);
    this.showNewForm.set(false);
    this.newSetName.set('');
    this.newSetDesc.set('');
    this.openSet(set);
  }

  // ── Delete a set ─────────────────────────────────────────────────────────
  deleteSet(id: string, event: MouseEvent): void {
    event.stopPropagation();
    this.tsService.remove(id);
    if (this.activeSetId() === id) this.closeSet();
    this.toast.info('Test set removed');
  }

  // ── Save canvas order back to service ─────────────────────────────────────
  saveSet(): void {
    const id = this.activeSetId();
    if (!id) return;
    this.tsService.setCases(id, this.canvasIds());
    this.toast.success('Test Set saved');
  }

  // ── CDK Drag-and-Drop handlers ────────────────────────────────────────────

  /** Drop INTO canvas from the available list */
  dropOnCanvas(event: CdkDragDrop<TestCase[]>): void {
    if (event.previousContainer === event.container) {
      // Reorder within canvas
      const ids = [...this.canvasIds()];
      moveItemInArray(ids, event.previousIndex, event.currentIndex);
      this.canvasIds.set(ids);
    } else {
      // Transfer from available list → canvas
      const dragged = event.previousContainer.data[event.previousIndex];
      const ids = [...this.canvasIds()];
      ids.splice(event.currentIndex, 0, dragged.id);
      this.canvasIds.set(ids);
    }
  }

  /** Remove a case from the canvas back to available */
  removeFromCanvas(caseId: string): void {
    this.canvasIds.update(ids => ids.filter(id => id !== caseId));
  }

  critColor(c: string): string {
    const map: Record<string, string> = { Critical: '#ef4444', High: '#f97316', Medium: '#eab308', Low: '#22c55e' };
    return map[c] ?? '#6b7280';
  }
}

