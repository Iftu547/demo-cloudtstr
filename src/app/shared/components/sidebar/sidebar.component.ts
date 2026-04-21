import { Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';

interface NavChild { label: string; route: string; icon?: string; }
interface NavItem {
  label: string;
  icon: string;
  route?: string;
  children?: NavChild[];
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.scss']
})
export class SidebarComponent {
  @Input() open = true;
  @Output() navigate = new EventEmitter<void>();

  readonly designOpen = signal(true);

  readonly nav: NavItem[] = [
    { label: 'Dashboard', icon: 'home', route: '/dashboard/home' },
    {
      label: 'Design',
      icon: 'layers',
      children: [
        { label: 'Test Cases', route: '/dashboard/design/test-cases' },
        { label: 'Test Set',   route: '/dashboard/design/test-set' },
        { label: 'Custom',     route: '/dashboard/design/custom' },
        { label: 'Repository', route: '/dashboard/design/repository' }
      ]
    }
  ];

  toggleDesign(): void {
    this.designOpen.update((v) => !v);
  }

  onChildNav(): void {
    this.navigate.emit();
  }
}
