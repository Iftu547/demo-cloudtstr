import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs/operators';

// ─────────────────────────────────────────────────────────────────────────────
// TestStep — shared by template mode and every API provider
// ─────────────────────────────────────────────────────────────────────────────
export interface TestStep {
  id: string;
  stepNumber: number;
  action: string;
  target: string;
  testData: string;
  expectedResult: string;
}

interface ApiMessage  { role: 'user'; content: string; }
interface ApiRequest  { model: string; max_tokens: number; messages: ApiMessage[]; }
interface OpenAIRes   { choices: { message: { content: string } }[]; }

@Injectable({ providedIn: 'root' })
export class AiStepsService {

  private readonly http = inject(HttpClient);
  private readonly BACKEND = 'http://localhost:3001';

  private uid = 0;
  private nextId(): string { return `step-${++this.uid}-${Date.now()}`; }

  /**
   * Generates structured test steps.
   *
   * ACTIVE MODE: template-based — no API key, no network, instant, works offline.
   *
   * TO SWITCH TO A LIVE AI: comment out the `return of(...)` line and
   * uncomment one of the API blocks below. The Observable<TestStep[]> return
   * type is shared — the calling component needs zero changes.
   */
  generateSteps(
    name: string,
    businessScenario: string,
    description: string
  ): Observable<TestStep[]> {
    return this.http
      .post<{ steps: Omit<TestStep, 'id'>[] }>(`${this.BACKEND}/ai/generate-steps`, { name, businessScenario, description })
      .pipe(map(res => (res.steps ?? []).map(s => ({ ...s, id: this.nextId() }))));
  }

  private buildPrompt(name: string, scenario: string, desc: string): string {
    return `You are a QA engineer. Generate detailed test steps for the test case below.
Test Case Name: ${name}
Business Scenario: ${scenario || '(not provided)'}
Description: ${desc || '(not provided)'}
Return ONLY a JSON array (no markdown, no extra text):
[{ "stepNumber":1,"action":"...","target":"...","testData":"...","expectedResult":"..." }]
Produce 5-8 concise, actionable steps.`;
  }

  private parseJsonSteps(raw: string): TestStep[] {
    const cleaned = raw.replace(/```(?:json)?/gi, '').replace(/```/g, '').trim();
    try {
      const parsed = JSON.parse(cleaned) as Omit<TestStep, 'id'>[];
      return Array.isArray(parsed) ? parsed.map(s => ({ ...s, id: this.nextId() })) : [];
    } catch { return []; }
  }

  // ── Template generator ────────────────────────────────────────────────────
  private templateGenerate(name: string, scenario: string, desc: string): TestStep[] {
    const text = [name, scenario, desc].join(' ').toLowerCase();
    return this.matchPattern(text).map((r, i) => ({ id: this.nextId(), stepNumber: i + 1, ...r }));
  }

  private matchPattern(t: string): Omit<TestStep, 'id' | 'stepNumber'>[] {
    if (this.has(t, ['login', 'sign in', 'signin', 'authentication', 'credentials', 'onboarding']))
      return [
        { action: 'Navigate to login page', target: 'Login URL', testData: 'Valid URL', expectedResult: 'Login form is displayed' },
        { action: 'Enter username', target: 'Username field', testData: 'user@example.com', expectedResult: 'Username entered in field' },
        { action: 'Enter password', target: 'Password field', testData: 'ValidPass@123', expectedResult: 'Password masked and entered' },
        { action: 'Click Sign In button', target: 'Sign In button', testData: '', expectedResult: 'Authentication request sent' },
        { action: 'Verify redirect to dashboard', target: 'Dashboard page', testData: '', expectedResult: 'User on dashboard with profile visible' },
        { action: 'Verify session token is set', target: 'Browser storage', testData: '', expectedResult: 'Auth token present in localStorage/cookie' },
      ];
    if (this.has(t, ['password reset', 'forgot password', 'reset password', 'account recovery']))
      return [
        { action: 'Navigate to Forgot Password page', target: 'Forgot Password link', testData: '', expectedResult: 'Password reset form displayed' },
        { action: 'Enter registered email address', target: 'Email input', testData: 'user@example.com', expectedResult: 'Email accepted' },
        { action: 'Click Send Reset Email', target: 'Submit button', testData: '', expectedResult: 'Success message shown' },
        { action: 'Open reset email within 60s', target: 'Email inbox', testData: 'Reset email', expectedResult: 'Reset link present and valid' },
        { action: 'Click reset link and enter new password', target: 'Reset form', testData: 'NewPass@2025', expectedResult: 'Password updated successfully' },
        { action: 'Log in with new credentials', target: 'Login form', testData: 'NewPass@2025', expectedResult: 'Login succeeds with new password' },
      ];
    if (this.has(t, ['register', 'signup', 'sign up', 'create account', 'registration']))
      return [
        { action: 'Navigate to registration page', target: 'Register URL', testData: 'Valid URL', expectedResult: 'Registration form displayed' },
        { action: 'Enter full name', target: 'Full Name field', testData: 'John Doe', expectedResult: 'Name is entered' },
        { action: 'Enter email address', target: 'Email field', testData: 'john@example.com', expectedResult: 'Email entered and format validated' },
        { action: 'Enter and confirm password', target: 'Password / Confirm fields', testData: 'SecurePass@1', expectedResult: 'Passwords match — validation passes' },
        { action: 'Click Register button', target: 'Register button', testData: '', expectedResult: 'Account creation request sent' },
        { action: 'Verify confirmation or auto-login', target: 'Email inbox or dashboard', testData: '', expectedResult: 'User confirmed or redirected to dashboard' },
      ];
    if (this.has(t, ['logout', 'sign out', 'signout']))
      return [
        { action: 'Verify user is currently logged in', target: 'Dashboard page', testData: '', expectedResult: 'User profile visible in header' },
        { action: 'Click user avatar / profile menu', target: 'User menu trigger', testData: '', expectedResult: 'Dropdown opens with Sign Out option' },
        { action: 'Click Sign Out', target: 'Sign Out menu item', testData: '', expectedResult: 'Logout initiated' },
        { action: 'Verify redirect to login page', target: 'Login page URL', testData: '', expectedResult: 'User is on login page' },
        { action: 'Verify session token removed', target: 'Browser storage', testData: '', expectedResult: 'No auth token in localStorage/cookie' },
      ];
    if (this.has(t, ['upload', 'import', 'attach', 'file upload']))
      return [
        { action: 'Navigate to the upload section', target: 'Upload page / modal', testData: '', expectedResult: 'Upload interface visible' },
        { action: 'Click Choose File / Browse button', target: 'File input', testData: '', expectedResult: 'OS file picker opens' },
        { action: 'Select a valid file', target: 'File picker', testData: 'script.py (< 10 MB)', expectedResult: 'File name shown in upload area' },
        { action: 'Click Upload / Submit button', target: 'Upload button', testData: '', expectedResult: 'Progress indicator displayed' },
        { action: 'Verify upload success message', target: 'Toast / confirmation', testData: '', expectedResult: 'File appears in repository list' },
      ];
    if (this.has(t, ['export', 'download', 'csv', 'pdf', 'generate report']))
      return [
        { action: 'Navigate to report / export section', target: 'Reports page', testData: '', expectedResult: 'Export options visible' },
        { action: 'Apply filters', target: 'Filter controls', testData: 'Status: Passed, Last 7 days', expectedResult: 'Filtered data displayed' },
        { action: 'Click Export / Download button', target: 'Export button', testData: '', expectedResult: 'File download initiates' },
        { action: 'Verify file is downloaded', target: 'Downloads folder', testData: '', expectedResult: 'File exists with correct extension' },
        { action: 'Open file and verify content', target: 'Downloaded file', testData: '', expectedResult: 'Correct headers and data rows present' },
      ];
    if (this.has(t, ['search', 'filter', 'query', 'find']))
      return [
        { action: 'Navigate to the relevant list page', target: 'List page', testData: '', expectedResult: 'Full unfiltered list displayed' },
        { action: 'Enter search term in search box', target: 'Search input', testData: 'TC-1001', expectedResult: 'Input accepts the term' },
        { action: 'Press Enter or click Search', target: 'Search button', testData: '', expectedResult: 'Results filtered to matching records' },
        { action: 'Verify matching results shown', target: 'Results list', testData: '', expectedResult: 'Only matching records listed' },
        { action: 'Clear search and verify list resets', target: 'Clear / X button', testData: '', expectedResult: 'Full unfiltered list restored' },
      ];
    if (this.has(t, ['payment', 'billing', 'invoice', 'checkout', 'subscription']))
      return [
        { action: 'Navigate to billing / checkout page', target: 'Billing page', testData: '', expectedResult: 'Billing form displayed' },
        { action: 'Select subscription plan', target: 'Plan selector', testData: 'Pro — $49/mo', expectedResult: 'Selection reflected in order summary' },
        { action: 'Enter payment card details', target: 'Card fields', testData: '4242 4242 4242 4242', expectedResult: 'Details entered and validated' },
        { action: 'Click Pay / Confirm button', target: 'Submit button', testData: '', expectedResult: 'Payment processed' },
        { action: 'Verify invoice generated', target: 'Success page / email', testData: '', expectedResult: 'Invoice PDF generated and emailed' },
      ];
    if (this.has(t, ['performance', 'load time', 'speed', 'response time', 'sla']))
      return [
        { action: 'Open Chrome DevTools Performance tab', target: 'Browser DevTools', testData: 'Clear cache', expectedResult: 'Tool ready to record' },
        { action: 'Navigate to target page (cold start)', target: 'Page URL', testData: 'No cache', expectedResult: 'Page starts loading' },
        { action: 'Measure Time to First Byte (TTFB)', target: 'Network panel', testData: '', expectedResult: 'TTFB < 200 ms' },
        { action: 'Measure First Contentful Paint (FCP)', target: 'Performance panel', testData: '', expectedResult: 'FCP < 1.5 s' },
        { action: 'Verify full page load within SLA', target: 'Load event', testData: '', expectedResult: 'Page fully loaded in < 2 s' },
      ];
    if (this.has(t, ['delete', 'remove', 'archive']))
      return [
        { action: 'Navigate to list containing target record', target: 'List page', testData: '', expectedResult: 'Record is visible' },
        { action: 'Click delete icon on target record', target: 'Delete button', testData: 'Target record ID', expectedResult: 'Confirmation dialog appears' },
        { action: 'Confirm deletion in the dialog', target: 'Confirm button', testData: '', expectedResult: 'Delete request sent' },
        { action: 'Verify record removed from list', target: 'List page', testData: '', expectedResult: 'Record gone from view' },
        { action: 'Verify record not retrievable via search', target: 'Search / API', testData: 'Deleted record ID', expectedResult: 'Not found result returned' },
      ];
    if (this.has(t, ['edit', 'update', 'modify', 'change']))
      return [
        { action: 'Navigate to the record to be edited', target: 'Detail / list page', testData: '', expectedResult: 'Record is displayed' },
        { action: 'Click Edit button', target: 'Edit button / icon', testData: '', expectedResult: 'Edit form opens with pre-filled data' },
        { action: 'Update the required field(s)', target: 'Input fields', testData: 'Updated value', expectedResult: 'New value entered' },
        { action: 'Click Save / Update button', target: 'Save button', testData: '', expectedResult: 'Update request sent' },
        { action: 'Verify updated value shown', target: 'Record detail view', testData: '', expectedResult: 'Field reflects the new value' },
      ];
    if (this.has(t, ['dashboard', 'chart', 'analytics', 'metric', 'reporting']))
      return [
        { action: 'Log in and navigate to dashboard', target: 'Dashboard URL', testData: '', expectedResult: 'Dashboard page loads' },
        { action: 'Verify all stat cards display data', target: 'Stat card components', testData: '', expectedResult: 'Total, Passed, Failed, Pending counts shown' },
        { action: 'Verify charts render without errors', target: 'Chart components', testData: '', expectedResult: 'Charts visible and match stats' },
        { action: 'Apply a date range filter', target: 'Date picker', testData: 'Last 30 days', expectedResult: 'Stats and charts update' },
        { action: 'Verify recent activity table populated', target: 'Activity table', testData: '', expectedResult: 'Last 5 activities listed with correct data' },
      ];
    if (this.has(t, ['notification', 'email', 'alert', 'notify']))
      return [
        { action: 'Trigger the event that generates a notification', target: 'Action / system event', testData: '', expectedResult: 'Event recorded in system' },
        { action: 'Verify in-app notification appears', target: 'Notification bell / toast', testData: '', expectedResult: 'Notification visible with correct message' },
        { action: 'Click notification to view details', target: 'Notification item', testData: '', expectedResult: 'Linked page or detail view opens' },
        { action: 'Verify email notification received', target: 'Email inbox', testData: 'Registered email', expectedResult: 'Email arrives within 60s with correct content' },
      ];
    // ── Default generic steps ─────────────────────────────────────────────
    return [
      { action: 'Set up preconditions and test data', target: 'System / database', testData: 'As per test plan', expectedResult: 'Environment is ready' },
      { action: 'Navigate to the relevant feature page', target: 'Application UI', testData: '', expectedResult: 'Feature page is displayed correctly' },
      { action: 'Perform the primary test action', target: 'Feature under test', testData: 'Valid input data', expectedResult: 'System responds as expected' },
      { action: 'Verify the expected outcome', target: 'Result area / confirmation', testData: '', expectedResult: 'Output matches requirement specification' },
      { action: 'Verify no console errors or side effects', target: 'Browser console / logs', testData: '', expectedResult: 'No errors or warnings' },
      { action: 'Clean up test data if required', target: 'System / database', testData: 'Created test records', expectedResult: 'Environment restored to pre-test state' },
    ];
  }

  private has(text: string, keywords: string[]): boolean {
    return keywords.some(k => text.includes(k));
  }
}
