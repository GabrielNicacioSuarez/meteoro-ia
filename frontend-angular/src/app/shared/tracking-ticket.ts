import { Component, computed, input, signal } from '@angular/core';
import { groupTrackingCode } from '../core/tracking-code';

@Component({
  selector: 'app-tracking-ticket',
  template: `
    <div class="ticket">
      <p class="ticket-label" id="ticket-label">Tu código de seguimiento</p>
      <p class="ticket-code" aria-labelledby="ticket-label">
        @for (group of groups(); track $index) {
          <span>{{ group }}</span>
        }
      </p>
      <button type="button" class="ticket-copy" (click)="copy()">
        {{ copied() ? 'Código copiado' : 'Copiar código' }}
      </button>
    </div>
  `,
})
export class TrackingTicket {
  readonly code = input.required<string>();
  protected readonly groups = computed(() => groupTrackingCode(this.code()));
  protected readonly copied = signal(false);

  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.code());
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2500);
    } catch {
      this.copied.set(false);
    }
  }
}
