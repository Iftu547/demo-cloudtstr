import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

export type StatTone = 'primary' | 'success' | 'danger' | 'warning' | 'info';

@Component({
  selector: 'app-stat-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './stat-card.component.html',
  styleUrls: ['./stat-card.component.scss']
})
export class StatCardComponent {
  @Input({ required: true }) label!: string;
  @Input({ required: true }) value!: string | number;
  @Input() delta?: string;
  @Input() deltaPositive = true;
  @Input() icon: 'check' | 'x' | 'clock' | 'layers' | 'folder' | 'spark' = 'spark';
  @Input() tone: StatTone = 'primary';
}
