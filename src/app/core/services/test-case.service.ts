import { Injectable, Signal, computed, signal } from '@angular/core';
import { TestCase } from '../../shared/models/test-case.model';

// v2 schema — bumped to avoid loading legacy shape from older builds.
const STORAGE_KEY = 'Testiq.testcases.v2';
const RUN_LOG_KEY  = 'Testiq.runlog.v1';

const now = Date.now();
const day = 86_400_000;

/** One entry per calendar date (ISO yyyy-mm-dd → run count). */
export interface RunLogEntry { date: string; count: number; }

/** Build realistic seed run history for the last 18 weeks. */
function buildSeedRunLog(): RunLogEntry[] {
  const entries: RunLogEntry[] = [];
  for (let i = 125; i >= 0; i--) {
    const d = new Date(now - i * day);
    const dow = d.getDay();
    const dateStr = d.toISOString().slice(0, 10);
    const base  = (dow === 0 || dow === 6) ? 20 : 80;
    const noise = Math.floor(Math.sin(i * 1.3) * 40 + Math.cos(i * 0.7) * 30);
    const count = Math.max(0, base + noise + Math.floor((i % 5) * 10));
    entries.push({ date: dateStr, count });
  }
  return entries;
}

/** Six realistic seed records covering varied modules, types and statuses. */
const SEED: TestCase[] = [
  {
    id: 'TC-1001',
    name: 'Verify user login with valid credentials',
    businessScenario: 'Authentication & onboarding flow',
    type: 'Functional',
    criticality: 'High',
    application: 'Testiq Web',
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
    createdDate: new Date(now - day * 6).toISOString()
  },
  {
    id: 'TC-1002',
    name: 'Validate password reset email flow',
    businessScenario: 'Account recovery',
    type: 'Regression',
    criticality: 'Medium',
    application: 'Testiq Web',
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
    createdDate: new Date(now - day * 4).toISOString()
  },
  {
    id: 'TC-1003',
    name: 'Check dashboard chart loads under 2s',
    businessScenario: 'Dashboard performance SLA',
    type: 'Performance',
    criticality: 'Critical',
    application: 'Testiq Web',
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
    createdDate: new Date(now - day * 3).toISOString()
  },
  {
    id: 'TC-1004',
    name: 'Export test report to CSV',
    businessScenario: 'Reporting & data export',
    type: 'Functional',
    criticality: 'Medium',
    application: 'Testiq Web',
    product: 'Reporting Suite',
    module: 'Reports',
    environment: 'QA',
    requirement: 'REQ-031 • Reporting Export',
    testDataType: 'Mocked',
    description:
      'Verify that a user can export the current test-run report as a valid CSV file with correct headers and row data.',
    tags: ['export', 'csv', 'reports'],
    devOpsId: 'WI-1356',
    uploadScript: false,
    markPrivate: false,
    status: 'Passed',
    createdDate: new Date(now - day * 2).toISOString()
  },
  {
    id: 'TC-1005',
    name: 'Upload automation script to repository',
    businessScenario: 'Script management & versioning',
    type: 'Integration',
    criticality: 'High',
    application: 'Testiq Web',
    product: 'Automation Engine',
    module: 'Repository',
    environment: 'Staging',
    requirement: 'REQ-045 • Repository Upload',
    testDataType: 'Static',
    description:
      'Assert that a Playwright script file can be uploaded, version-tagged, and retrieved via the repository API.',
    tags: ['repository', 'upload', 'playwright'],
    devOpsId: 'WI-1402',
    uploadScript: true,
    markPrivate: false,
    status: 'In Progress',
    createdDate: new Date(now - day).toISOString()
  },
  {
    id: 'TC-1006',
    name: 'Verify invoice PDF generation for Pro plan',
    businessScenario: 'Billing & subscription management',
    type: 'Functional',
    criticality: 'Critical',
    application: 'Admin Console',
    product: 'Core Platform',
    module: 'Billing',
    environment: 'UAT',
    requirement: 'REQ-001 • User Auth',
    testDataType: 'Dynamic',
    description:
      'Confirm that a Pro-plan invoice is generated as a valid PDF, contains the correct line items, and is emailed to the account owner.',
    tags: ['billing', 'invoice', 'pdf'],
    devOpsId: 'WI-1489',
    uploadScript: false,
    markPrivate: true,
    status: 'Draft',
    createdDate: new Date(now).toISOString()
  }
];

@Injectable({ providedIn: 'root' })
export class TestCaseService {
  private readonly _list   = signal<TestCase[]>(this.readStore());
  private readonly _runLog = signal<RunLogEntry[]>(this.readRunLog());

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

  // ── Run Log ──────────────────────────────────────────────────────────────

  /** Read-only signal of the run log. */
  readonly runLog = this._runLog.asReadonly();

  /** Record one run for today. */
  logRun(): void {
    const today = new Date().toISOString().slice(0, 10);
    const log = [...this._runLog()];
    const idx = log.findIndex(e => e.date === today);
    if (idx >= 0) {
      log[idx] = { ...log[idx], count: log[idx].count + 1 };
    } else {
      log.push({ date: today, count: 1 });
    }
    this._runLog.set(log);
    this.persistRunLog(log);
  }

  // ── Formal CRUD API ──────────────────────────────────────────────────────

  /** Returns the read-only signal of the full test-case list. */
  getAll(): Signal<TestCase[]> {
    return this._list.asReadonly();
  }

  /** Returns a computed signal that resolves to the matching record (or undefined). */
  getById(id: string): Signal<TestCase | undefined> {
    return computed(() => this._list().find(t => t.id === id));
  }

  /** Creates a new test case, prepends it to the list, and persists. */
  create(tc: TestCase): void {
    this.add(tc);
  }

  /** Deletes a test case by id and persists. */
  delete(id: string): void {
    this.remove(id);
  }

  // ── Helpers ──────────────────────────────────────────────────────────────

  /** Generates the next sequential ID like TC-1007. */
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
    } catch { /* ignore quota */ }
  }

  private readRunLog(): RunLogEntry[] {
    if (typeof localStorage === 'undefined') return buildSeedRunLog();
    try {
      const raw = localStorage.getItem(RUN_LOG_KEY);
      if (!raw) {
        const seed = buildSeedRunLog();
        localStorage.setItem(RUN_LOG_KEY, JSON.stringify(seed));
        return seed;
      }
      const parsed = JSON.parse(raw) as RunLogEntry[];
      return Array.isArray(parsed) && parsed.length ? parsed : buildSeedRunLog();
    } catch {
      return buildSeedRunLog();
    }
  }

  private persistRunLog(log: RunLogEntry[]): void {
    try { localStorage.setItem(RUN_LOG_KEY, JSON.stringify(log)); } catch { /* ignore quota */ }
  }
}
