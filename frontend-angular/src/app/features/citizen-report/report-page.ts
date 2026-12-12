import { DecimalPipe } from '@angular/common';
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
import { catchError, concatMap, from, map, of, toArray } from 'rxjs';
import { CreateIncidentResponse, GeoPoint } from '../../core/report.models';
import { HeroMap } from '../../shared/hero-map';
import { Icon } from '../../shared/icon';
import { LocationPicker } from '../../shared/location-picker';
import { TrackingTicket } from '../../shared/tracking-ticket';

const MAX_DESCRIPTION = 4000;
const MAX_EVIDENCE_FILES = 5;
const MAX_EVIDENCE_BYTES = 5 * 1024 * 1024;

interface EvidenceSelection {
  file: File;
  previewUrl: string;
}

/** Formato que espera <input type="datetime-local">, en hora local: 2026-12-11T14:30 */
function toLocalInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

@Component({
  selector: 'app-report-page',
  imports: [ReactiveFormsModule, RouterLink, LocationPicker, TrackingTicket, Icon, HeroMap, DecimalPipe],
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
  protected readonly selectedEvidence = signal<EvidenceSelection[]>([]);
  protected readonly evidenceError = signal<string | null>(null);
  protected readonly evidenceUploadSummary = signal<string | null>(null);
  protected readonly uploadingEvidence = signal(false);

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
    this.destroyRef.onDestroy(() => this.clearSelectedEvidence());
  }

  protected onLocationChange(point: GeoPoint | null): void {
    this.location.set(point);
    this.persistDraft();
  }

  protected onEvidenceSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    this.clearSelectedEvidence();
    this.evidenceError.set(null);

    const accepted: File[] = [];
    const rejected: string[] = [];
    for (const file of files) {
      if (accepted.length >= MAX_EVIDENCE_FILES) {
        rejected.push(file.name + ' (máximo de 5 fotografías)');
        continue;
      }
      const typeAllowed = file.type === 'image/jpeg' || file.type === 'image/png'
        || (!file.type && /\\.(jpe?g|png)$/i.test(file.name));
      if (!typeAllowed) {
        rejected.push(file.name + ' (solo JPG o PNG)');
        continue;
      }
      if (file.size <= 0 || file.size > MAX_EVIDENCE_BYTES) {
        rejected.push(file.name + ' (máximo 5 MB)');
        continue;
      }
      accepted.push(file);
    }

    this.selectedEvidence.set(accepted.map((file) => ({ file, previewUrl: URL.createObjectURL(file) })));
    if (rejected.length) {
      this.evidenceError.set('No se añadieron: ' + rejected.join(', ') + '.');
    }
  }

  protected removeEvidence(index: number): void {
    const current = this.selectedEvidence();
    const selected = current[index];
    if (selected) URL.revokeObjectURL(selected.previewUrl);
    this.selectedEvidence.set(current.filter((_, i) => i !== index));
    this.evidenceError.set(null);
  }

  protected submit(): void {
    this.submitted.set(true);
    this.errorMessage.set(null);
    this.evidenceUploadSummary.set(null);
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
        next: (response) => this.uploadEvidenceThenFinish(response),
        error: (message: string) => {
          this.submitting.set(false);
          this.errorMessage.set(message);
        },
      });
  }

  private uploadEvidenceThenFinish(response: CreateIncidentResponse): void {
    const files = this.selectedEvidence().map((item) => item.file);
    if (!files.length) {
      this.completeSubmission(response, 0, []);
      return;
    }

    this.uploadingEvidence.set(true);
    from(files).pipe(
      concatMap((file) => this.api.uploadEvidence(response.reportId, file).pipe(
        map(() => ({ fileName: file.name, uploaded: true })),
        catchError((error: unknown) => of({
          fileName: file.name,
          uploaded: false,
          reason: typeof error === 'string' ? error : 'No se pudo subir el archivo',
        })),
      )),
      toArray(),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((results) => {
      const uploaded = results.filter((item) => item.uploaded).length;
      const failed = results.filter((item) => !item.uploaded).map((item) => item.fileName);
      this.uploadingEvidence.set(false);
      this.completeSubmission(response, uploaded, failed);
    });
  }

  private completeSubmission(response: CreateIncidentResponse, uploaded: number, failed: string[]): void {
    const total = this.selectedEvidence().length;
    this.submitting.set(false);
    this.result.set(response);
    if (total > 0) {
      this.evidenceUploadSummary.set(
        failed.length === 0
          ? `Se adjuntaron correctamente ${uploaded} de ${total} fotografías.`
          : `El reporte sí se registró. Se adjuntaron ${uploaded} de ${total} fotografías; no se pudieron subir: ${failed.join(', ')}. Puedes informar al equipo al dar seguimiento.`,
      );
    }
    this.clearSelectedEvidence();
    rememberReport({
      code: response.trackingCode,
      createdAt: response.createdAt,
      category: response.suggestedCategory,
    });
    clearDraft();
    window.scrollTo({ top: 0 });
  }

  private clearSelectedEvidence(): void {
    for (const item of this.selectedEvidence()) {
      URL.revokeObjectURL(item.previewUrl);
    }
    this.selectedEvidence.set([]);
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
    this.evidenceUploadSummary.set(null);
    this.evidenceError.set(null);
    this.clearSelectedEvidence();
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
