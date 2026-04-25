import { Component, EventEmitter, HostListener, Input, Output, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';
import { HelpModalComponent } from '../help-modal/help-modal.component';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, HelpModalComponent],
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss']
})
export class HeaderComponent {
  @Input() pageTitle = 'Dashboard';
  @Output() menuToggle = new EventEmitter<void>();

  private auth = inject(AuthService);
  readonly user = this.auth.user;
  readonly initials = computed(() => this.user()?.initials ?? 'U');
  readonly dropdownOpen = signal(false);
  readonly helpOpen = signal(false);

  toggleDropdown(): void {
    this.dropdownOpen.update(v => !v);
  }

  closeDropdown(): void {
    this.dropdownOpen.set(false);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.profile') && !target.closest('.profile-dropdown')) {
      this.dropdownOpen.set(false);
    }
  }

  logout(): void {
    this.dropdownOpen.set(false);
    this.auth.logout();
  }
}
