import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule, TitleCasePipe } from '@angular/common';
import { trigger, style, animate, transition } from '@angular/animations';
import { ExecutionService } from '../../../core/services/execution.service';

@Component({
  selector: 'app-execution-panel',
  standalone: true,
  imports: [CommonModule, TitleCasePipe],
  templateUrl: './execution-panel.component.html',
  styleUrls: ['./execution-panel.component.scss'],
  animations: [
    trigger('slideIn', [
      transition(':enter', [
        style({ transform: 'translateY(100%)', opacity: 0 }),
        animate('260ms cubic-bezier(0.4,0,0.2,1)', style({ transform: 'translateY(0)', opacity: 1 }))
      ]),
      transition(':leave', [
        animate('200ms ease-in', style({ transform: 'translateY(100%)', opacity: 0 }))
      ])
    ])
  ]
})
export class ExecutionPanelComponent {
  readonly svc = inject(ExecutionService);
  readonly lightboxSrc = signal<string | null>(null);

  readonly passedCount = computed(() =>
    this.svc.steps().filter(s => s.status === 'passed').length
  );
  readonly failedCount = computed(() =>
    this.svc.steps().filter(s => s.status === 'failed').length
  );

  expandShot(src: string): void {
    this.lightboxSrc.set(src);
  }
}
