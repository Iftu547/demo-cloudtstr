/**
 * Test Case domain model.
 * Mirrors the "New Test Case" form: Identity → Classification → Details.
 */

export type Criticality = 'Critical' | 'High' | 'Medium' | 'Low';

export type TestCaseStatus =
  | 'Draft'
  | 'Pending'
  | 'In Progress'
  | 'Passed'
  | 'Failed';

/** A single saved test step */
export interface SavedStep {
  id: string;
  stepNumber: number;
  action: string;
  target: string;
  testData: string;
  expectedResult: string;
}

/** Per-step execution result streamed from the runner */
export type StepResultStatus = 'pending' | 'running' | 'passed' | 'failed' | 'skipped';
export interface StepResult {
  stepId: string;
  stepNumber: number;
  action: string;
  target: string;
  testData: string;
  expectedResult: string;
  status: StepResultStatus;
  actualResult?: string;
  screenshot?: string;
  durationMs?: number;
  error?: string;
}

/** A complete execution run for one test case */
export type RunStatus = 'idle' | 'queued' | 'running' | 'passed' | 'failed' | 'error';
export interface ExecutionRun {
  runId: string;
  testCaseId: string;
  startedAt: string;
  finishedAt?: string;
  status: RunStatus;
  steps: StepResult[];
}

/** Predefined option lists used by the modal selects. */
export const TEST_CASE_TYPES = [
  'Functional',
  'Regression',
  'Smoke',
  'Sanity',
  'Integration',
  'UI',
  'API',
  'Performance',
  'Security'
] as const;
export type TestCaseType = (typeof TEST_CASE_TYPES)[number];

export const APPLICATIONS = [
  'Testiq Web',
  'Testiq Mobile',
  'Admin Console',
  'Public API'
] as const;

export const PRODUCTS = [
  'Core Platform',
  'Automation Engine',
  'Reporting Suite',
  'Integrations Hub'
] as const;

export const MODULES = [
  'Authentication',
  'Dashboard',
  'Test Cases',
  'Reports',
  'Repository',
  'Billing',
  'Settings'
] as const;

export const ENVIRONMENTS = ['Dev', 'QA', 'Staging', 'UAT', 'Production'] as const;

export const REQUIREMENTS = [
  'REQ-001 • User Auth',
  'REQ-014 • Reset Flow',
  'REQ-022 • Dashboard SLA',
  'REQ-031 • Reporting Export',
  'REQ-045 • Repository Upload'
] as const;

export const TEST_DATA_TYPES = ['Static', 'Dynamic', 'Mocked', 'Synthetic'] as const;

export const CRITICALITIES: Criticality[] = ['Critical', 'High', 'Medium', 'Low'];

export interface TestCase {
  id: string;

  // Identity
  name: string;
  businessScenario: string;

  // Classification
  type: TestCaseType | string;
  criticality: Criticality;
  application: string;
  product: string;
  module: string;
  environment: string;
  requirement?: string;
  testDataType: string;

  // Details
  description: string;
  tags: string[];
  devOpsId?: string;
  uploadScript: boolean;
  markPrivate: boolean;

  // System
  status: TestCaseStatus;
  createdDate: string; // ISO
  savedSteps?: SavedStep[];
}
