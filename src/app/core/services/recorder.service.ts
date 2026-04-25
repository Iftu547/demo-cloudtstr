import { Injectable, inject } from '@angular/core';
import { Subject } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { TestStep } from './ai-steps.service';

export interface RecordedEvent {
  type: 'click' | 'input' | 'submit' | 'navigate';
  selector?: string;
  label?: string;
  tag?: string;
  inputType?: string;
  value?: string;
  placeholder?: string;
  url?: string;
  ts?: number;
}

@Injectable({ providedIn: 'root' })
export class RecorderService {
  private readonly SERVER = 'http://localhost:3001';
  private readonly WS_URL = 'ws://localhost:3001';
  private ws: WebSocket | null = null;
  private http = inject(HttpClient);

  readonly liveEvents$ = new Subject<RecordedEvent>();
  readonly wsStatus$ = new Subject<'connected' | 'disconnected' | 'error'>();

  connectWs(): void {
    this.ws = new WebSocket(this.WS_URL);
    this.ws.onopen = () => this.wsStatus$.next('connected');
    this.ws.onclose = () => this.wsStatus$.next('disconnected');
    this.ws.onerror = () => this.wsStatus$.next('error');
    this.ws.onmessage = (msg) => {
      try {
        const payload = JSON.parse(msg.data);
        if (payload.type === 'event') this.liveEvents$.next(payload.data);
        if (payload.type === 'navigate') this.liveEvents$.next({ type: 'navigate', url: payload.url });
      } catch {}
    };
  }

  disconnectWs(): void {
    this.ws?.close();
    this.ws = null;
  }

  async startRecording(url: string): Promise<void> {
    const res = await fetch(`${this.SERVER}/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(err.error ?? 'Server error');
    }
  }

  async stopRecording(): Promise<RecordedEvent[]> {
    const res = await fetch(`${this.SERVER}/stop`, { method: 'POST' });
    const data = await res.json();
    return data.events ?? [];
  }

  /** Convert raw DOM events → AI-labelled TestSteps via Groq */
  async eventsToSteps(events: RecordedEvent[]): Promise<Omit<TestStep, 'id' | 'stepNumber'>[]> {
    const draft = events
      .map(e => this.eventToDraftStep(e))
      .filter((s): s is Omit<TestStep, 'id' | 'stepNumber'> => s !== null);

    if (!draft.length) return [];

    try {
      const res = await firstValueFrom(
        this.http.post<{ steps: Omit<TestStep, 'id' | 'stepNumber'>[] }>(
          `${this.SERVER}/ai/label-steps`, { draft }
        )
      );
      return res.steps ?? draft;
    } catch {
      return draft;
    }
  }

  private eventToDraftStep(e: RecordedEvent): Omit<TestStep, 'id' | 'stepNumber'> | null {
    switch (e.type) {
      case 'navigate':
        return {
          action: 'Navigate to page',
          target: e.url ?? '',
          testData: e.url ?? '',
          expectedResult: 'Page loads successfully'
        };
      case 'click':
        return {
          action: `Click "${e.label}"`,
          target: e.selector ?? e.label ?? '',
          testData: '',
          expectedResult: `"${e.label}" responds to click`
        };
      case 'input': {
        const field = e.placeholder || e.label || 'field';
        return {
          action: `Enter value in ${field}`,
          target: e.selector ?? '',
          testData: e.value ?? '',
          expectedResult: `${field} accepts the input`
        };
      }
      case 'submit':
        return {
          action: 'Submit the form',
          target: e.selector ?? 'form',
          testData: '',
          expectedResult: 'Form is submitted successfully'
        };
      default:
        return null;
    }
  }
}
