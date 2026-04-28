import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { TestCaseService } from './test-case.service';
import {
  ExecutionRun,
  RunStatus,
  StepResult,
  TestCase,
  TestCaseStatus
} from '../../shared/models/test-case.model';

const WS_URL = 'ws://localhost:3001';
const API_URL = 'http://localhost:3001';

@Injectable({ providedIn: 'root' })
export class ExecutionService {
  readonly panelOpen = signal(false);
  readonly activeRun = signal<ExecutionRun | null>(null);

  readonly runStatus = computed<RunStatus>(() => this.activeRun()?.status ?? 'idle');
  readonly steps = computed<StepResult[]>(() => this.activeRun()?.steps ?? []);
  readonly progress = computed(() => {
    const run = this.activeRun();
    if (!run || !run.steps.length) return 0;
    const done = run.steps.filter(s => s.status === 'passed' || s.status === 'failed' || s.status === 'skipped').length;
    return Math.round((done / run.steps.length) * 100);
  });

  private ws: WebSocket | null = null;
  private wsRetries = 0;
  private readonly MAX_RETRIES = 5;

  constructor(private http: HttpClient, private testCaseService: TestCaseService) {
    this.connectWs();
  }

  private connectWs(): void {
    if (this.ws && this.ws.readyState < 2) return; // already open/connecting
    if (this.wsRetries >= this.MAX_RETRIES) return; // stop after 5 failures
    try {
      this.ws = new WebSocket(WS_URL);
      this.ws.onopen = () => { this.wsRetries = 0; };
      this.ws.onmessage = (ev) => {
        try { this.handleMessage(JSON.parse(ev.data)); } catch (_) {}
      };
      this.ws.onclose = () => {
        this.ws = null;
        this.wsRetries++;
        if (this.wsRetries < this.MAX_RETRIES) {
          const delay = Math.min(1000 * Math.pow(2, this.wsRetries), 30000);
          setTimeout(() => this.connectWs(), delay);
        }
      };
      this.ws.onerror = () => { this.ws?.close(); };
    } catch (_) {}
  }

  /** Call this to manually reconnect (e.g. after server restart) */
  reconnect(): void {
    this.wsRetries = 0;
    this.ws?.close();
    this.connectWs();
  }

  private handleMessage(msg: any): void {
    if (msg.type === 'run-start') {
      const run: ExecutionRun = {
        runId: msg.runId,
        testCaseId: msg.testCaseId,
        startedAt: msg.startedAt,
        status: 'running',
        steps: []
      };
      this.activeRun.set(run);
      this.panelOpen.set(true);
    } else if (msg.type === 'step-result') {
      const run = this.activeRun();
      if (!run || run.runId !== msg.runId) return;
      const step: StepResult = {
        stepId: msg.stepId,
        stepNumber: msg.stepNumber,
        action: msg.action,
        target: msg.target,
        testData: msg.testData,
        expectedResult: msg.expectedResult,
        status: msg.status,
        actualResult: msg.actualResult,
        screenshot: msg.screenshot,
        durationMs: msg.durationMs,
        error: msg.error
      };
      // Replace or append
      const existing = run.steps.findIndex(s => s.stepId === step.stepId);
      const newSteps = [...run.steps];
      if (existing >= 0) newSteps[existing] = step;
      else newSteps.push(step);
      this.activeRun.set({ ...run, steps: newSteps });
    } else if (msg.type === 'run-end') {
      const run = this.activeRun();
      if (!run || run.runId !== msg.runId) return;
      this.activeRun.set({
        ...run,
        status: msg.status,
        finishedAt: msg.finishedAt
      });
      const tc = this.testCaseService.getById(run.testCaseId)();
      if (tc) {
        const tcStatus: TestCaseStatus = msg.status === 'passed' ? 'Passed' : 'Failed';
        this.testCaseService.update({ ...tc, status: tcStatus });
        this.testCaseService.logRun();
      }
    }
  }

  runTestCase(tc: TestCase): void {
    if (!tc.savedSteps?.length) return;
    this.panelOpen.set(true);
    this.http.post<{ ok: boolean; runId: string }>(`${API_URL}/execute`, { testCase: tc }).subscribe({
      error: (err) => {
        const run = this.activeRun();
        if (run) this.activeRun.set({ ...run, status: 'error' });
        console.error('Execution request failed', err);
      }
    });
  }

  closePanel(): void {
    this.panelOpen.set(false);
  }

  clearRun(): void {
    this.activeRun.set(null);
    this.panelOpen.set(false);
  }
}
