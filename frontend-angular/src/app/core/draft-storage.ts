/** Guarda el borrador del reporte en este navegador para no perderlo si falla la señal. */
const KEY = 'meteoro.report-draft.v1';

export interface ReportDraft {
  description: string;
  addressReference: string;
  occurredAt: string;
  latitude: number | null;
  longitude: number | null;
}

export function loadDraft(): ReportDraft | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as ReportDraft) : null;
  } catch {
    return null;
  }
}

export function saveDraft(draft: ReportDraft): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(draft));
  } catch {
    // Sin almacenamiento disponible (modo privado): el formulario sigue funcionando.
  }
}

export function clearDraft(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Ignorar.
  }
}
