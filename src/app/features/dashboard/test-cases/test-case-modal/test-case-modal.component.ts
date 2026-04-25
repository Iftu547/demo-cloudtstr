import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  Renderer2,
  SimpleChanges,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  APPLICATIONS,
  CRITICALITIES,
  Criticality,
  ENVIRONMENTS,
  MODULES,
  PRODUCTS,
  REQUIREMENTS,
  TEST_CASE_TYPES,
  TEST_DATA_TYPES,
  TestCase,
  TestCaseStatus
} from '../../../../shared/models/test-case.model';
import { ToastService } from '../../../../core/services/toast.service';
import { DropdownComponent } from '../../../../shared/components/dropdown/dropdown.component';
import { AiStepsService, TestStep } from '../../../../core/services/ai-steps.service';
import { TestStepService } from '../../../../core/services/test-step.service';
import { CaptureModalComponent } from './capture-modal/capture-modal.component';

@Component({
  selector: 'app-test-case-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DropdownComponent, CaptureModalComponent],
  templateUrl: './test-case-modal.component.html',
  styleUrls: ['./test-case-modal.component.scss']
})
export class TestCaseModalComponent implements OnChanges, OnDestroy {
  @Input() open = false;
  @Input() suggestedId = '';
  @Input() editCase: TestCase | null = null;
  @Output() closed = new EventEmitter<void>();
  @Output() saved = new EventEmitter<TestCase>();

  private fb = inject(FormBuilder);
  private toast = inject(ToastService);
  private el = inject(ElementRef);
  private renderer = inject(Renderer2);
  private aiStepsService = inject(AiStepsService);
  readonly testStepService = inject(TestStepService);

  // AI step generation state
  readonly stepsLoading = signal(false);
  readonly stepsError = signal<string | null>(null);
  // Steps list is owned by TestStepService — expose for template
  readonly steps = this.testStepService.steps;
  // Capture modal state
  readonly captureOpen = signal(false);
  // Drag-and-drop state
  readonly dragIndex = signal<number | null>(null);

  get isEditMode(): boolean { return this.editCase !== null; }

  // Option lists for selects
  readonly types = TEST_CASE_TYPES;
  readonly criticalities = CRITICALITIES;
  readonly applications = APPLICATIONS;
  readonly products = PRODUCTS;
  readonly modules = MODULES;
  readonly environments = ENVIRONMENTS;
  readonly requirements = REQUIREMENTS;
  readonly dataTypes = TEST_DATA_TYPES;
  readonly statusOptions: TestCaseStatus[] = ['Draft', 'Pending', 'In Progress', 'Passed', 'Failed'];

  // Tag chip input state
  readonly tags = signal<string[]>([]);
  readonly tagInput = signal('');

  readonly form = this.fb.nonNullable.group({
    // Identity
    name: ['', [Validators.required, Validators.minLength(3)]],
    businessScenario: ['', Validators.required],

    // Classification
    type: ['', Validators.required],
    criticality: ['Medium' as Criticality, Validators.required],
    application: ['', Validators.required],
    product: ['', Validators.required],
    module: ['', Validators.required],
    environment: ['', Validators.required],
    requirement: [''],
    testDataType: ['', Validators.required],

    // Details
    description: [''],
    devOpsId: [''],
    uploadScript: [false],
    markPrivate: [false],

    // Status (used in edit mode)
    status: ['Draft' as TestCaseStatus]
  });

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open']) {
      if (this.open) {
        // Move host to <body> — escapes all stacking contexts (sidebar, topbar, etc.)
        this.renderer.appendChild(document.body, this.el.nativeElement);
        // Lock background scroll
        this.renderer.setStyle(document.body, 'overflow', 'hidden');
        this.resetForm();
        if (this.editCase) {
          this.populateForm(this.editCase);
        }
      } else {
        this.renderer.setStyle(document.body, 'overflow', '');
      }
    }
  }

  ngOnDestroy(): void {
    this.renderer.setStyle(document.body, 'overflow', '');
  }

  /** Reset to a clean slate every time the modal opens. */
  private resetForm(): void {
    this.testStepService.clear();
    this.stepsError.set(null);
    this.stepsLoading.set(false);
    this.dragIndex.set(null);
    this.form.reset({
      name: '',
      businessScenario: '',
      type: '',
      criticality: 'Medium',
      application: '',
      product: '',
      module: '',
      environment: '',
      requirement: '',
      testDataType: '',
      description: '',
      devOpsId: '',
      uploadScript: false,
      markPrivate: false,
      status: 'Draft'
    });
    this.tags.set([]);
    this.tagInput.set('');
  }

  /** Populate the form with an existing test case for editing. */
  private populateForm(tc: TestCase): void {
    this.form.patchValue({
      name: tc.name,
      businessScenario: tc.businessScenario,
      type: tc.type,
      criticality: tc.criticality,
      application: tc.application,
      product: tc.product,
      module: tc.module,
      environment: tc.environment,
      requirement: tc.requirement ?? '',
      testDataType: tc.testDataType,
      description: tc.description ?? '',
      devOpsId: tc.devOpsId ?? '',
      uploadScript: tc.uploadScript,
      markPrivate: tc.markPrivate,
      status: tc.status
    });
    this.tags.set([...(tc.tags ?? [])]);
    if (tc.savedSteps?.length) {
      this.testStepService.setSteps(tc.savedSteps);
    }
  }

  setCriticality(c: Criticality): void {
    this.form.controls.criticality.setValue(c);
  }

  toggle(field: 'uploadScript' | 'markPrivate'): void {
    const ctrl = this.form.controls[field];
    ctrl.setValue(!ctrl.value);
  }

  /** Tag chip behavior: Enter / comma adds, Backspace on empty removes last. */
  onTagKeydown(event: KeyboardEvent): void {
    const value = this.tagInput().trim();
    if ((event.key === 'Enter' || event.key === ',') && value) {
      event.preventDefault();
      this.addTag(value);
    } else if (event.key === 'Backspace' && !value && this.tags().length) {
      this.tags.update((list) => list.slice(0, -1));
    }
  }

  onTagInput(event: Event): void {
    this.tagInput.set((event.target as HTMLInputElement).value);
  }

  private addTag(raw: string): void {
    const tag = raw.replace(/,/g, '').trim();
    if (!tag) return;
    if (this.tags().includes(tag)) return;
    this.tags.update((list) => [...list, tag]);
    this.tagInput.set('');
  }

  removeTag(tag: string): void {
    this.tags.update((list) => list.filter((t) => t !== tag));
  }

  close(): void {
    this.closed.emit();
  }

  onBackdrop(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal-backdrop')) {
      this.close();
    }
  }

  /**
   * "Define" footer button → generates AI test steps from name, business
   * scenario and description. Only Test Case Name is required.
   */
  onDefine(): void {
    const name = this.form.controls.name.value.trim();
    const businessScenario = this.form.controls.businessScenario.value.trim();
    const description = this.form.controls.description.value.trim();

    if (!name) {
      this.form.controls.name.markAsTouched();
      this.toast.error('Enter a Test Case Name before generating steps.');
      return;
    }

    this.stepsLoading.set(true);
    this.stepsError.set(null);
    this.testStepService.clear();

    this.aiStepsService.generateSteps(name, businessScenario, description).subscribe({
      next: (steps) => {
        this.testStepService.setSteps(steps);
        this.stepsLoading.set(false);
        if (!steps.length) {
          this.stepsError.set('No steps returned. Try adding a description.');
        }
      },
      error: () => {
        this.stepsLoading.set(false);
        this.stepsError.set('Generation failed. Check your connection.');
        this.toast.error('Step generation failed.');
      }
    });
  }

  // ── Drag-and-drop handlers ────────────────────────────────────────────────
  onDragStart(index: number): void {
    this.dragIndex.set(index);
  }

  onDragOver(event: DragEvent, index: number): void {
    event.preventDefault();
    const from = this.dragIndex();
    if (from !== null && from !== index) {
      this.testStepService.reorderSteps(from, index);
      this.dragIndex.set(index);
    }
  }

  onDrop(): void {
    this.dragIndex.set(null);
  }

  /** Inline cell edit — fires on (change) so intermediate keystrokes don't thrash signals. */
  updateStepField(
    id: string,
    field: 'action' | 'target' | 'testData' | 'expectedResult',
    event: Event
  ): void {
    this.testStepService.updateStep(id, { [field]: (event.target as HTMLInputElement).value });
  }

  /** "Save" footer button → validate and persist the test case. */
  onSave(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.error('Please complete all required fields.');
      return;
    }

    const v = this.form.getRawValue();
    const tc: TestCase = {
      id: this.editCase ? this.editCase.id : this.suggestedId,
      name: v.name.trim(),
      businessScenario: v.businessScenario.trim(),
      type: v.type,
      criticality: v.criticality,
      application: v.application,
      product: v.product,
      module: v.module,
      environment: v.environment,
      requirement: v.requirement || undefined,
      testDataType: v.testDataType,
      description: v.description.trim(),
      tags: [...this.tags()],
      devOpsId: v.devOpsId.trim() || undefined,
      uploadScript: v.uploadScript,
      markPrivate: v.markPrivate,
      status: this.editCase ? v.status : 'Draft',
      createdDate: this.editCase ? this.editCase.createdDate : new Date().toISOString(),
      savedSteps: this.testStepService.steps().map((s, i) => ({ ...s, stepNumber: i + 1 }))
    };

    this.saved.emit(tc);
  }

  /** Open the visual recorder modal */
  onCapture(): void { this.captureOpen.set(true); }

  /** Receive recorded steps from CaptureModal and load them into TestStepService */
  onCaptureStepsReady(steps: Omit<TestStep, 'id' | 'stepNumber'>[]): void {
    const withIds = steps.map((s, i) => ({
      ...s,
      id: `cap-${Date.now()}-${i}`,
      stepNumber: i + 1
    }));
    this.testStepService.setSteps(withIds);
    this.captureOpen.set(false);
  }
  onClarify(): void { this.toast.info('Clarification request sent to author.'); }
  onRefresh(): void {
    this.resetForm();
    this.toast.info('Form reset.');
  }
}
