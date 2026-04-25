import { Injectable, computed, signal } from '@angular/core';
import { TestCase } from '../../shared/models/test-case.model';

export interface TestSet {
  id: string;
  name: string;
  description: string;
  createdDate: string;
  caseIds: string[];   // ordered list of test case IDs in this set
}

const STORAGE_KEY = 'Testiq.testsets.v1';

@Injectable({ providedIn: 'root' })
export class TestSetService {
  private readonly _sets = signal<TestSet[]>(this.load());

  readonly list = this._sets.asReadonly();
  readonly count = computed(() => this._sets().length);

  private load(): TestSet[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  }

  private save(): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this._sets()));
  }

  nextId(): string {
    const max = this._sets().reduce((m, s) => {
      const n = parseInt(s.id.replace('TS-', ''), 10);
      return isNaN(n) ? m : Math.max(m, n);
    }, 1000);
    return `TS-${max + 1}`;
  }

  add(set: TestSet): void {
    this._sets.update(list => [set, ...list]);
    this.save();
  }

  update(set: TestSet): void {
    this._sets.update(list => list.map(s => s.id === set.id ? set : s));
    this.save();
  }

  remove(id: string): void {
    this._sets.update(list => list.filter(s => s.id !== id));
    this.save();
  }

  setCases(setId: string, caseIds: string[]): void {
    this._sets.update(list =>
      list.map(s => s.id === setId ? { ...s, caseIds } : s)
    );
    this.save();
  }
}
