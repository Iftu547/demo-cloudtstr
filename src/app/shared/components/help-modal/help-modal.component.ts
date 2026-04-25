import { Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface HelpSample { label: string; value: string; }
export interface HelpStep {
  icon: string;
  title: string;
  description: string;
  tip?: string;
  sample?: HelpSample[];
}
export interface HelpSection { id: string; label: string; icon: string; steps: HelpStep[]; }

@Component({
  selector: 'app-help-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './help-modal.component.html',
  styleUrls: ['./help-modal.component.scss']
})
export class HelpModalComponent {
  @Input() open = false;
  @Output() closed = new EventEmitter<void>();

  readonly activeSection = signal('getting-started');

  readonly sections: HelpSection[] = [
    {
      id: 'getting-started',
      label: 'Getting Started',
      icon: '🚀',
      steps: [
        {
          icon: '🔐',
          title: 'Login to Testiq',
          description: 'Sign in with your credentials. Your session is saved securely in the browser.',
          sample: [
            { label: 'Email', value: 'admin@test.com' },
            { label: 'Password', value: 'password123' }
          ]
        },
        {
          icon: '🏠',
          title: 'Dashboard Overview',
          description: 'After login you land on the Dashboard. It shows key stats: total test cases, passed, failed, and pending counts, plus a recent activity feed.',
          tip: 'Stat cards update in real time as you add or run test cases.'
        },
        {
          icon: '🧭',
          title: 'Navigation Sidebar',
          description: 'Use the left sidebar to move between sections: Dashboard, Test Cases, Test Set, Custom, and Repository.',
          tip: 'Click the hamburger icon (☰) in the top-left to collapse the sidebar for more space.'
        },
        {
          icon: '⚙️',
          title: 'Backend Server',
          description: 'AI generation, the Visual Recorder, and the Execution Engine require the Node.js backend running on port 3001.',
          sample: [
            { label: 'Start command', value: 'node /path/to/server/index.js' },
            { label: 'Expected output', value: 'Recorder server ready on http://localhost:3001' }
          ]
        }
      ]
    },
    {
      id: 'test-cases',
      label: 'Test Cases',
      icon: '🧪',
      steps: [
        {
          icon: '➕',
          title: 'Create a Test Case',
          description: 'Click "Create Test Case" (top-right). Fill in all required fields across three sections: Identity, Classification, and Details.',
          sample: [
            { label: 'Test Case Name', value: 'Login with valid credentials' },
            { label: 'Business Scenario', value: 'User should be able to log in with correct email and password' },
            { label: 'Type', value: 'Functional' },
            { label: 'Criticality', value: 'High' },
            { label: 'Application', value: 'Testiq Web' },
            { label: 'Product', value: 'Core Platform' },
            { label: 'Module', value: 'Authentication' },
            { label: 'Environment', value: 'QA' },
            { label: 'Test Data Type', value: 'Static' },
            { label: 'Description', value: 'Verify that a registered user can log in using valid credentials' },
            { label: 'Tags', value: 'login, auth, smoke' },
            { label: 'DevOps ID', value: 'DEV-1042' }
          ]
        },
        {
          icon: '🤖',
          title: 'Generate Steps with AI (Define)',
          description: 'After filling the form, click "Define" in the modal footer. The AI reads your Name, Scenario, and Description and auto-generates executable test steps.',
          tip: 'The more detailed your Description, the better the generated steps.'
        },
        {
          icon: '✏️',
          title: 'Edit Steps — Use CSS Selectors',
          description: 'Review all AI-generated steps. The Target column must be a CSS selector or a full URL — never plain English.',
          sample: [
            { label: 'Step 1 — navigate', value: 'https://practicetestautomation.com/practice-test-login/' },
            { label: 'Step 2 — type → Target', value: '#username' },
            { label: 'Step 2 — type → Test Data', value: 'student' },
            { label: 'Step 3 — type → Target', value: '#password' },
            { label: 'Step 3 — type → Test Data', value: 'Password123' },
            { label: 'Step 4 — click → Target', value: '#submit' },
            { label: 'Step 5 — assert → Target', value: '.post-title' },
            { label: 'Step 5 — assert → Expected Result', value: 'Logged In Successfully' }
          ]
        },
        {
          icon: '🎬',
          title: 'Visual Recorder (Capture)',
          description: 'Click "Capture" in the modal footer to open the Visual Recorder. Enter a URL, click "Start Recording", interact with the page, then click "Stop". AI labels the actions as test steps automatically.',
          tip: 'Backend server must be running for the Capture feature to work.'
        },
        {
          icon: '🔍',
          title: 'Search & Filter',
          description: 'Search by ID, name, application, module, scenario, or tag. Filter by Status or Criticality. Toggle Grid / List view with the icons top-right.',
          tip: 'Combine search + filter for precise results in large test suites.'
        }
      ]
    },
    {
      id: 'execution',
      label: 'Execution Engine',
      icon: '⚡',
      steps: [
        {
          icon: '▶️',
          title: 'Run a Test Case',
          description: 'Each test case card has a ▶ play button (top-right, purple). It is grey/disabled if the case has no saved steps. Click it to execute the test via Puppeteer headless Chrome.',
          tip: 'Save the test case after adding steps — the ▶ button activates only when steps are saved.'
        },
        {
          icon: '📊',
          title: 'Execution Results Panel',
          description: 'The panel slides up from the bottom showing live per-step results: ✓ passed, ✗ failed, spinning = running. Each step shows the action, target, duration (ms), and a screenshot thumbnail.',
          tip: 'Click any screenshot thumbnail to open it full-screen.'
        },
        {
          icon: '🛑',
          title: 'Failure Handling',
          description: 'Execution stops on the first failed step. The error is shown in red. Common errors: wrong CSS selector, assertion text not found, navigation timeout.',
          sample: [
            { label: 'Element not found', value: 'Fix: use correct CSS selector (#id or .class)' },
            { label: 'Assertion failed', value: 'Fix: check expected result text matches page exactly' },
            { label: 'Navigation timeout', value: 'Fix: check URL is correct and site is reachable' }
          ]
        },
        {
          icon: '⚙️',
          title: 'All Supported Actions',
          description: 'Steps can use any of these actions:',
          sample: [
            { label: 'navigate', value: 'Go to a URL (target = https://...)' },
            { label: 'type', value: 'Type into a field (target = CSS selector, testData = text)' },
            { label: 'click', value: 'Click an element (target = CSS selector)' },
            { label: 'assert', value: 'Verify text on page (expectedResult = text to find)' },
            { label: 'wait', value: 'Pause execution (testData = milliseconds, e.g. 2000)' },
            { label: 'select', value: 'Choose dropdown option (target = CSS, testData = value)' },
            { label: 'hover', value: 'Hover over element (target = CSS selector)' },
            { label: 'press', value: 'Press keyboard key (testData = Enter, Tab, Escape…)' }
          ]
        }
      ]
    },
    {
      id: 'test-set',
      label: 'Test Sets',
      icon: '📦',
      steps: [
        {
          icon: '📋',
          title: 'What is a Test Set?',
          description: 'A Test Set is a named collection (suite) of test cases. Group related tests together — e.g. "Smoke Suite", "Regression Pack", "Sprint 14 Tests".',
        },
        {
          icon: '🆕',
          title: 'Create a Test Set',
          description: 'Go to Design → Test Set. Click "+ New Test Set". Enter a name and optional description.',
          sample: [
            { label: 'Name', value: 'Smoke Suite — Authentication' },
            { label: 'Description', value: 'Core login and logout smoke tests for every release' }
          ]
        },
        {
          icon: '🖱️',
          title: 'Add Cases via Drag & Drop',
          description: 'The left panel lists all your test cases. Drag any card from the left and drop it onto the right canvas. Reorder cases inside the canvas by dragging them up or down.',
          tip: 'Only test cases with saved steps can be run — add steps to them first.'
        },
        {
          icon: '💾',
          title: 'Save a Test Set',
          description: 'Click "Save". The set persists locally across sessions. You can edit, rename, or delete sets at any time.',
        }
      ]
    },
    {
      id: 'tips',
      label: 'Tips & Tricks',
      icon: '💡',
      steps: [
        {
          icon: '🎯',
          title: 'CSS Selectors Quick Reference',
          description: 'Use these patterns in the Target field of your steps:',
          sample: [
            { label: '#username', value: 'Element with id="username"' },
            { label: '.post-title', value: 'Element with class="post-title"' },
            { label: 'input[type="email"]', value: 'Email input field' },
            { label: 'button[type="submit"]', value: 'Submit button' },
            { label: '[placeholder="Search"]', value: 'Input with matching placeholder' },
            { label: '[aria-label="Close"]', value: 'Element with aria-label="Close"' }
          ]
        },
        {
          icon: '🌐',
          title: 'Free Practice Test Sites',
          description: 'Use these sites to practise test automation without needing a real app:',
          sample: [
            { label: 'Login practice', value: 'https://practicetestautomation.com/practice-test-login/' },
            { label: 'Login credentials', value: 'student / Password123' },
            { label: 'Form practice', value: 'https://demoqa.com/automation-practice-form' },
            { label: 'Todo app', value: 'https://todomvc.com/examples/react/dist/' }
          ]
        },
        {
          icon: '🏷️',
          title: 'Tags & Organisation',
          description: 'Add tags like "smoke", "regression", "auth", "sprint-14" to test cases. Tags appear as chips on cards and let you filter tests instantly.',
          tip: 'Press Enter or comma after typing a tag to add it. Click × on the chip to remove it.'
        },
        {
          icon: '🔁',
          title: 'Edit & Re-run',
          description: 'You can edit a test case at any time using the ✏ icon on the card. After updating steps, click Update then ▶ Run again. Old results are cleared when you start a new run.',
        }
      ]
    }
  ];

  setSection(id: string): void { this.activeSection.set(id); }

  get currentSection(): HelpSection {
    return this.sections.find(s => s.id === this.activeSection()) ?? this.sections[0];
  }

  onBackdrop(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('help-backdrop')) {
      this.closed.emit();
    }
  }
}
