import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-custom',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './custom.component.html',
  styleUrls: ['./custom.component.scss']
})
export class CustomComponent {
  private route = inject(ActivatedRoute);

  readonly title       = this.route.snapshot.data['title']       as string;
  readonly description = this.route.snapshot.data['description'] as string;
  readonly accent      = this.route.snapshot.data['accent']      as string;
  readonly iconType    = this.route.snapshot.data['iconType']    as string;
  readonly features    = this.route.snapshot.data['features']    as string[];

  readonly notified = signal(false);
  onNotify(): void { this.notified.set(true); }
}
