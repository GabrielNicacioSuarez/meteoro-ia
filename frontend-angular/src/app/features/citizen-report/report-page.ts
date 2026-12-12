import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CATEGORY_LABELS, PRIORITY_LABELS, categoryLabel } from '../../core/labels';
import { clearDraft, loadDraft, saveDraft } from '../../core/draft-storage';
import { FIRE_DEPARTMENT, POLICE } from '../../core/emergency';
import { preventionLinks } from '../../core/modules';
import { rememberReport } from '../../core/recent-reports';
import { ReportApiService } from '../../core/report-api.service';
import { CreateIncidentResponse, GeoPoint } from '../../core/report.models';
import { HeroMap } from '../../shared/hero-map';
import { Icon } from '../../shared/icon';
import { LocationPicker } from '../../shared/location-picker';
import { TrackingTicket } from '../../shared/tracking-ticket';

const MAX_DESCRIPTION = 4000;

/** Formato que espera <input type="datetime-local">, en hora local: 2026-12-11T14:30 */
function toLocalInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

@Component({
  selector: 'app-report-page',
  imports: [ReactiveFormsModule, RouterLink, LocationPicker, TrackingTicket, Icon, HeroMap],
  templateUrl: './report-page.html',
})
export class ReportPage {
  private readonly api = inject(ReportApiService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly preventionLinks = preventionLinks();
  protected readonly fire = FIRE_DEPARTMENT;
  protected readonly police = POLICE;
  protected readonly maxDescription = MAX_DESCRIPTION;
  protected readonly categoryLabel = categoryLabel;
  protected readonly priorityLabels = PRIORITY_LABELS;
  protected readonly categoryLabels = CATEGORY_LABELS;
  /** El incidente no puede haber empezado en el futuro. */
  protected readonly maxOccurredAt = toLocalInput(new Date());

  protected readonly form = new FormGroup({
    description: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(10), Validators.maxLength(MAX_DESCRIPTION)],
    }),
    addressReference: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(500)] }),
    occurredAt: new FormControl('', { nonNullable: true }),
  });

  protected readonly location = signal<GeoPoint | null>(null);
  protected readonly submitting = signal(false);
  protected readonly submitted = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly result = signal<CreateIncidentResponse | null>(null);
  protected readonly restoredDraft = signal(false);

  constructor() {
    const draft = loadDraft();
    if (draft) {
      this.form.patchValue({
        description: draft.description,
        addressReference: draft.addressReference,
        occurredAt: draft.occurredAt,
      });
      if (draft.latitude !== null && draft.longitude !== null) {
        this.location.set({ latitude: draft.latitude, longitude: draft.longitude });
      }
      this.restoredDraft.set(Boolean(draft.description));
    }

    this.form.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.persistDraft());
  }

  protected onLocationChange(point: GeoPoint | null): void {
    this.location.set(point);
    this.persistDraft();
  }

  protected submit(): void {
    this.submitted.set(true);
    this.errorMessage.set(null);
    const point = this.location();
    if (this.form.invalid || !point) {
      this.form.markAllAsTouched();
      this.focusFirstError(!point);
      return;
    }

    const value = this.form.getRawValue();
    this.submitting.set(true);
    this.api
      .createReport({
        description: value.description.trim(),
        occurredAt: value.occurredAt ? new Date(value.occurredAt).toISOString() : null,
        location: point,
        addressReference: value.addressReference.trim() || null,
      })
      .subscribe({
        next: (response) => {
          this.submitting.set(false);
          this.result.set(response);
          rememberReport({
            code: response.trackingCode,
            createdAt: response.createdAt,
            category: response.suggestedCategory,
          });
          clearDraft();
          window.scrollTo({ top: 0 });
        },
        error: (message: string) => {
          this.submitting.set(false);
          this.errorMessage.set(message);
        },
      });
  }

  /** Desplaza la página hasta el formulario y deja el cursor en la descripción. */
  protected goToForm(): void {
    const reduceMotion =
      typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('formulario')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    document.getElementById('description')?.focus({ preventScroll: true });
  }

  protected setOccurredNow(): void {
    this.form.controls.occurredAt.setValue(toLocalInput(new Date()));
  }

  protected relatedText(count: number): string {
    return count === 1 ? 'Hay 1 reporte parecido cerca' : `Hay ${count} reportes parecidos cerca`;
  }

  protected startNewReport(): void {
    this.result.set(null);
    this.submitted.set(false);
    this.restoredDraft.set(false);
    this.form.reset();
    this.location.set(null);
    clearDraft();
  }

  protected showError(control: 'description' | 'addressReference'): boolean {
    const c = this.form.controls[control];
    return c.invalid && (c.touched || this.submitted());
  }

  /** Lleva el cursor al primer problema para que no haya que buscarlo en un formulario largo. */
  private focusFirstError(missingLocation: boolean): void {
    setTimeout(() => {
      const target = missingLocation && !this.form.invalid
        ? document.getElementById('location-field')
        : document.querySelector<HTMLElement>('#formulario [aria-invalid="true"]');
      target?.scrollIntoView({ block: 'center', behavior: 'auto' });
      target?.focus({ preventScroll: true });
    });
  }

  private persistDraft(): void {
    const value = this.form.getRawValue();
    const point = this.location();
    saveDraft({
      description: value.description,
      addressReference: value.addressReference,
      occurredAt: value.occurredAt,
      latitude: point?.latitude ?? null,
      longitude: point?.longitude ?? null,
    });
  }
}
