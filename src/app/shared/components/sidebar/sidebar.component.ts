import { Component, EventEmitter, Input, Output, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

interface NavItem { label: string; icon: string; route: string; badge?: number; }
interface NavSection { label: string; items: NavItem[]; }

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

  private auth     = inject(AuthService);
  readonly user     = this.auth.user;
  readonly initials = computed(() => this.user()?.initials ?? 'U');

  logout(): void { this.auth.logout(); }

  readonly sections: NavSection[] = [
    {
      label: 'OVERVIEW',
      items: [
        { label: 'Monitoring',   icon: 'monitor', route: '/dashboard/home' },
        { label: 'Executions',   icon: 'play',    route: '/dashboard/executions' },
        { label: 'Schedules',    icon: 'clock',   route: '/dashboard/schedules' },
      ]
    },
    {
      label: 'QUALITY',
      items: [
        { label: 'Test cases',   icon: 'check',   route: '/dashboard/design/test-cases' },
        { label: 'Suites',       icon: 'layers',  route: '/dashboard/design/test-set' },
        { label: 'Defects',      icon: 'bug',     route: '/dashboard/defects' },
      ]
    },
    {
      label: 'PLATFORM',
      items: [
        { label: 'Modules',      icon: 'grid',    route: '/dashboard/design/custom' },
        { label: 'Environments', icon: 'server',  route: '/dashboard/design/repository' },
        { label: 'Integrations', icon: 'puzzle',  route: '/dashboard/integrations' },
      ]
    }
  ];

  onNav(): void { this.navigate.emit(); }
}
