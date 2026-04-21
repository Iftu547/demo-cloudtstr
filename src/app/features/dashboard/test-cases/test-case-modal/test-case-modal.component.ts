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

@Component({
  selector: 'app-test-case-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DropdownComponent],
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

  /** Footer "Define/Update" button → save the test case. */
  onDefine(): void {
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
      createdDate: this.editCase ? this.editCase.createdDate : new Date().toISOString()
    };

    this.saved.emit(tc);
  }

  /** Visual-only footer actions */
  onCapture(): void { this.toast.info('Screen capture attached to test case.'); }
  onClarify(): void { this.toast.info('Clarification request sent to author.'); }
  onRefresh(): void {
    this.resetForm();
    this.toast.info('Form reset.');
  }
}
