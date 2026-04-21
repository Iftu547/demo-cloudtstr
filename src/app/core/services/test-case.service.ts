import { Injectable, computed, signal } from '@angular/core';
import { TestCase } from '../../shared/models/test-case.model';

// v2 schema — bumped to avoid loading legacy shape from older builds.
const STORAGE_KEY = 'CloudTstar.testcases.v2';

/** Sample seed data so the dashboard isn't empty on first load. */
const SEED: TestCase[] = [
  {
    id: 'TC-1001',
    name: 'Verify user login with valid credentials',
    businessScenario: 'Authentication & onboarding flow',
    type: 'Functional',
    criticality: 'High',
    application: 'CloudTSTR Web',
    product: 'Core Platform',
    module: 'Authentication',
    environment: 'QA',
    requirement: 'REQ-001 • User Auth',
    testDataType: 'Static',
    description:
      'Validate that an existing user can sign in using valid credentials and lands on the dashboard.',
    tags: ['login', 'smoke', 'auth'],
    devOpsId: 'WI-1234',
    uploadScript: false,
    markPrivate: false,
    status: 'Passed',
    createdDate: new Date(Date.now() - 86400000 * 4).toISOString()
  },
  {
    id: 'TC-1002',
    name: 'Validate password reset email flow',
    businessScenario: 'Account recovery',
    type: 'Regression',
    criticality: 'Medium',
    application: 'CloudTSTR Web',
    product: 'Core Platform',
    module: 'Authentication',
    environment: 'Staging',
    requirement: 'REQ-014 • Reset Flow',
    testDataType: 'Dynamic',
    description: 'Trigger forgot-password and assert email delivery within 60s.',
    tags: ['password', 'email'],
    devOpsId: 'WI-1241',
    uploadScript: true,
    markPrivate: false,
    status: 'Pending',
    createdDate: new Date(Date.now() - 86400000 * 2).toISOString()
  },
  {
    id: 'TC-1003',
    name: 'Check dashboard chart loads under 2s',
    businessScenario: 'Dashboard performance SLA',
    type: 'Performance',
    criticality: 'Critical',
    application: 'CloudTSTR Web',
    product: 'Reporting Suite',
    module: 'Dashboard',
    environment: 'Production',
    requirement: 'REQ-022 • Dashboard SLA',
    testDataType: 'Synthetic',
    description: 'Measure first meaningful paint of analytics charts under 2 seconds.',
    tags: ['performance', 'charts'],
    devOpsId: 'WI-1300',
    uploadScript: true,
    markPrivate: true,
    status: 'Failed',
    createdDate: new Date(Date.now() - 86400000).toISOString()
  }
];

@Injectable({ providedIn: 'root' })
export class TestCaseService {
  private readonly _list = signal<TestCase[]>(this.readStore());

  /** Read-only signal of the current list. */
  readonly list = this._list.asReadonly();

  /** Aggregated stats for dashboard widgets. */
  readonly stats = computed(() => {
    const list = this._list();
    return {
      total: list.length,
      passed: list.filter((t) => t.status === 'Passed').length,
      failed: list.filter((t) => t.status === 'Failed').length,
      pending: list.filter(
        (t) =>
          t.status === 'Pending' ||
          t.status === 'In Progress' ||
          t.status === 'Draft'
      ).length,
      modules: new Set(list.map((t) => t.module)).size
    };
  });

  /** Generates the next sequential ID like TC-1004. */
  nextId(): string {
    const list = this._list();
    const max = list
      .map((t) => parseInt(t.id.replace(/[^\d]/g, ''), 10))
      .filter((n) => !isNaN(n))
      .reduce((a, b) => Math.max(a, b), 1000);
    return `TC-${max + 1}`;
  }

  add(tc: TestCase): void {
    const next = [tc, ...this._list()];
    this._list.set(next);
    this.persist(next);
  }

  update(tc: TestCase): void {
    const next = this._list().map((t) => (t.id === tc.id ? tc : t));
    this._list.set(next);
    this.persist(next);
  }

  remove(id: string): void {
    const next = this._list().filter((t) => t.id !== id);
    this._list.set(next);
    this.persist(next);
  }

  private readStore(): TestCase[] {
    if (typeof localStorage === 'undefined') return SEED;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return SEED;
      const parsed = JSON.parse(raw) as TestCase[];
      return Array.isArray(parsed) && parsed.length ? parsed : SEED;
    } catch {
      return SEED;
    }
  }

  private persist(list: TestCase[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {
      /* ignore quota errors in demo */
    }
  }
}
