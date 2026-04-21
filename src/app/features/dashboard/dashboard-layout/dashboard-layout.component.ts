import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs/operators';
import { HeaderComponent } from '../../../shared/components/header/header.component';
import { SidebarComponent } from '../../../shared/components/sidebar/sidebar.component';

const ROUTE_TITLES: Record<string, string> = {
  '/dashboard/home': 'Dashboard',
  '/dashboard/design/test-cases': 'Design • Test Cases',
  '/dashboard/design/test-set': 'Design • Test Set',
  '/dashboard/design/custom': 'Design • Custom',
  '/dashboard/design/repository': 'Design • Repository'
};

@Component({
  selector: 'app-dashboard-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, HeaderComponent, SidebarComponent],
  templateUrl: './dashboard-layout.component.html',
  styleUrls: ['./dashboard-layout.component.scss']
})
export class DashboardLayoutComponent {
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  readonly sidebarOpen = signal(true);
  readonly currentUrl = signal<string>(this.router.url);
  readonly pageTitle = computed(() => ROUTE_TITLES[this.currentUrl()] ?? 'Dashboard');

  constructor() {
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe((e) => this.currentUrl.set((e as NavigationEnd).urlAfterRedirects));
  }

  toggleSidebar(): void {
    this.sidebarOpen.update((v) => !v);
  }

  closeSidebarMobile(): void {
    if (window.innerWidth <= 1024) {
      this.sidebarOpen.set(false);
    }
  }
}
