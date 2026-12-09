import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CATEGORY_LABELS, PRIORITY_LABELS, categoryLabel } from '../../core/labels';
import { clearDraft, loadDraft, saveDraft } from '../../core/draft-storage';
import { ReportApiService } from '../../core/report-api.service';
import { CreateIncidentResponse, GeoPoint } from '../../core/report.models';
import { LocationPicker } from '../../shared/location-picker';
import { TrackingTicket } from '../../shared/tracking-ticket';

const MAX_DESCRIPTION = 4000;

@Component({
  selector: 'app-report-page',
  imports: [ReactiveFormsModule, RouterLink, LocationPicker, TrackingTicket],
  templateUrl: './report-page.html',
})
export class ReportPage {
  private readonly api = inject(ReportApiService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly maxDescription = MAX_DESCRIPTION;
  protected readonly categoryLabel = categoryLabel;
  protected readonly priorityLabels = PRIORITY_LABELS;
  protected readonly categoryLabels = CATEGORY_LABELS;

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
          clearDraft();
          window.scrollTo({ top: 0 });
        },
        error: (message: string) => {
          this.submitting.set(false);
          this.errorMessage.set(message);
        },
      });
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
