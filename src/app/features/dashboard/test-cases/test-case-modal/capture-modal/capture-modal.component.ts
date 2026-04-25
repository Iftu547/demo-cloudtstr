import {
  Component,
  EventEmitter,
  Input,
  Output,
  OnDestroy,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RecorderService, RecordedEvent } from '../../../../../core/services/recorder.service';
import { TestStepService } from '../../../../../core/services/test-step.service';
import { TestStep } from '../../../../../core/services/ai-steps.service';
import { Subscription } from 'rxjs';

type Phase = 'url' | 'recording' | 'processing' | 'done' | 'error';

@Component({
  selector: 'app-capture-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './capture-modal.component.html',
  styleUrls: ['./capture-modal.component.scss']
})
export class CaptureModalComponent implements OnDestroy {
  @Input() open = false;
  @Output() closed = new EventEmitter<void>();
  @Output() stepsReady = new EventEmitter<Omit<TestStep, 'id' | 'stepNumber'>[]>();

  private recorder = inject(RecorderService);
  private testStepService = inject(TestStepService);
  private sub: Subscription | null = null;

  readonly phase = signal<Phase>('url');
  readonly targetUrl = signal('');
  readonly liveEvents = signal<RecordedEvent[]>([]);
  readonly previewSteps = signal<Omit<TestStep, 'id' | 'stepNumber'>[]>([]);
  readonly errorMsg = signal('');

  async onStartRecording(): Promise<void> {
    const url = this.targetUrl().trim();
    if (!url) return;

    this.phase.set('recording');
    this.liveEvents.set([]);

    this.recorder.connectWs();
    this.sub = this.recorder.liveEvents$.subscribe(e => {
      this.liveEvents.update(list => [...list, e]);
    });

    try {
      await this.recorder.startRecording(url);
    } catch (err: any) {
      this.errorMsg.set('Could not connect to recorder server. Is it running? Run: cd server && npm install && node index.js');
      this.phase.set('error');
    }
  }

  async onStopRecording(): Promise<void> {
    this.phase.set('processing');
    this.sub?.unsubscribe();
    this.recorder.disconnectWs();

    try {
      const events = await this.recorder.stopRecording();
      const steps = await this.recorder.eventsToSteps(events);
      this.previewSteps.set(steps);
      this.phase.set('done');
    } catch (err: any) {
      this.errorMsg.set('Failed to process recording: ' + err.message);
      this.phase.set('error');
    }
  }

  onAddToTestCase(): void {
    this.stepsReady.emit(this.previewSteps());
    this.onClose();
  }

  onClose(): void {
    this.sub?.unsubscribe();
    this.recorder.disconnectWs();
    this.phase.set('url');
    this.liveEvents.set([]);
    this.previewSteps.set([]);
    this.errorMsg.set('');
    this.closed.emit();
  }

  eventIcon(type: string): string {
    const map: Record<string, string> = { click: '🖱', input: '⌨', navigate: '🌐', submit: '📤' };
    return map[type] ?? '•';
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    this.recorder.disconnectWs();
  }
}
