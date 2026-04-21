import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-custom',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './custom.component.html',
  styleUrls: ['./custom.component.scss']
})
export class CustomComponent {
  readonly theme = signal<'web3-dark' | 'midnight' | 'aurora'>('web3-dark');
  readonly density = signal<'compact' | 'comfort' | 'spacious'>('comfort');
  readonly autoRun = signal(true);
  readonly notifications = signal(true);
  readonly aiSuggestions = signal(false);

  readonly fields = [
    { name: 'Severity',    type: 'Select',  required: true,  active: true },
    { name: 'Sprint',      type: 'Text',    required: false, active: true },
    { name: 'Browser',     type: 'Select',  required: false, active: false },
    { name: 'Environment', type: 'Select',  required: true,  active: true }
  ];

  setTheme(t: 'web3-dark' | 'midnight' | 'aurora'): void { this.theme.set(t); }
  setDensity(d: 'compact' | 'comfort' | 'spacious'): void { this.density.set(d); }
  toggleAuto(): void   { this.autoRun.update((v) => !v); }
  toggleNotif(): void  { this.notifications.update((v) => !v); }
  toggleAi(): void     { this.aiSuggestions.update((v) => !v); }
}
