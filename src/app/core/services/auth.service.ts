import { Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';

/**
 * Lightweight auth service backed by localStorage for the demo.
 * Replace with a real auth provider when wiring to a backend.
 */
export interface SessionUser {
  email: string;
  name: string;
  initials: string;
  loggedAt: number;
}

const STORAGE_KEY = 'CloudTstar.session';

// Dummy credentials per spec
const DEMO_EMAIL = 'admin@test.com';
const DEMO_PASSWORD = 'admin123';

@Injectable({ providedIn: 'root' })
export class AuthService {
  /** Reactive signal exposing the current user (null when logged out). */
  readonly user = signal<SessionUser | null>(this.readSession());

  constructor(private router: Router) {}

  /** Returns true on success, false on invalid credentials. */
  login(email: string, password: string): boolean {
    const ok =
      email.trim().toLowerCase() === DEMO_EMAIL &&
      password === DEMO_PASSWORD;

    if (!ok) return false;

    const user: SessionUser = {
      email: DEMO_EMAIL,
      name: 'Admin User',
      initials: 'AU',
      loggedAt: Date.now()
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    this.user.set(user);
    return true;
  }

  logout(): void {
    localStorage.removeItem(STORAGE_KEY);
    this.user.set(null);
    this.router.navigateByUrl('/login');
  }

  isAuthenticated(): boolean {
    return this.user() !== null;
  }

 private readSession(): SessionUser | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const user = JSON.parse(raw) as SessionUser;
    
    // Expire session after 8 hours
    const EIGHT_HOURS = 8 * 60 * 60 * 1000;
    if (Date.now() - user.loggedAt > EIGHT_HOURS) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return user;
  } catch {
    return null;
  }
}
}
