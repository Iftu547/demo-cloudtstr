import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  forwardRef,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

@Component({
  selector: 'app-dropdown',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dropdown.component.html',
  styleUrls: ['./dropdown.component.scss'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DropdownComponent),
      multi: true
    }
  ]
})
export class DropdownComponent implements ControlValueAccessor, OnChanges {
  /** Array of string options to display */
  @Input() options: readonly string[] = [];
  /** Placeholder text shown when nothing is selected */
  @Input() placeholder = 'Select...';
  /** Optional label prefix shown inside the trigger button */
  @Input() label = '';
  /** For standalone (non-form) usage via [value] + (valueChange) */
  @Input() value = '';
  @Output() valueChange = new EventEmitter<string>();

  private el = inject(ElementRef);

  readonly selected = signal<string>('');
  readonly isOpen = signal(false);
  isDisabled = false;

  private onChange: (v: string) => void = () => {};
  private onTouched: () => void = () => {};

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['value']) {
      this.selected.set(this.value ?? '');
    }
  }

  toggle(): void {
    if (this.isDisabled) return;
    this.isOpen.update(v => !v);
    if (this.isOpen()) this.onTouched();
  }

  select(option: string): void {
    this.selected.set(option);
    this.onChange(option);
    this.valueChange.emit(option);
    this.isOpen.set(false);
  }

  // ControlValueAccessor
  writeValue(value: string): void { this.selected.set(value ?? ''); }
  registerOnChange(fn: (v: string) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(isDisabled: boolean): void { this.isDisabled = isDisabled; }

  @HostListener('document:click', ['$event.target'])
  onOutsideClick(target: EventTarget | null): void {
    if (target && !this.el.nativeElement.contains(target as Node)) {
      this.isOpen.set(false);
    }
  }
}
