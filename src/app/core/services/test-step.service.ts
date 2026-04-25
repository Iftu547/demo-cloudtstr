import { Injectable, computed, signal } from '@angular/core';
import { TestStep } from './ai-steps.service';

@Injectable({ providedIn: 'root' })
export class TestStepService {
  private readonly _steps = signal<TestStep[]>([]);

  /** Read-only reactive list of steps. */
  readonly steps = this._steps.asReadonly();

  /** Reactive count of steps. */
  readonly count = computed(() => this._steps().length);

  /** Replace the entire list (used after AI generation). */
  setSteps(steps: TestStep[]): void {
    this._steps.set(steps);
  }

  /** Clear all steps (called on modal reset). */
  clear(): void {
    this._steps.set([]);
  }

  /** Append a blank step to the end of the list. */
  addStep(): void {
    this._steps.update(list => [
      ...list,
      {
        id: `step-new-${Date.now()}`,
        stepNumber: list.length + 1,
        action: '',
        target: '',
        testData: '',
        expectedResult: ''
      }
    ]);
  }

  /** Update one or more fields of an existing step by id. */
  updateStep(id: string, changes: Partial<Omit<TestStep, 'id' | 'stepNumber'>>): void {
    this._steps.update(list =>
      list.map(s => s.id === id ? { ...s, ...changes } : s)
    );
  }

  /** Remove a step by id and renumber the remaining steps. */
  deleteStep(id: string): void {
    this._steps.update(list => this.renumber(list.filter(s => s.id !== id)));
  }

  /**
   * Move a step from one index to another (drag-and-drop reorder).
   * Steps are automatically renumbered after the move.
   */
  reorderSteps(fromIndex: number, toIndex: number): void {
    if (fromIndex === toIndex) return;
    this._steps.update(list => {
      const arr = [...list];
      const [moved] = arr.splice(fromIndex, 1);
      arr.splice(toIndex, 0, moved);
      return this.renumber(arr);
    });
  }

  private renumber(list: TestStep[]): TestStep[] {
    return list.map((s, i) => ({ ...s, stepNumber: i + 1 }));
  }
}
