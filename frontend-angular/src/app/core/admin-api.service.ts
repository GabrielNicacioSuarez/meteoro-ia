import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, tap, throwError } from 'rxjs';
import {
  AdminReportDetail,
  EvidenceMetadata,
  AdminReportPage,
  AdminMapReports,
  IncidentCategory,
  RelatedReportsResponse,
  ReportStatus,
  ReviewRequest,
} from './report.models';

const KEY = 'meteoro.admin.key';

/** La clave vive solo en sessionStorage: se borra al cerrar la pestaña. */
@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/v1/admin';
  private readonly key = signal<string | null>(read());

  readonly loggedIn = computed(() => this.key() !== null);

  login(key: string): Observable<void> {
    const headers = new HttpHeaders({ 'X-Admin-Key': key.trim() });
    return this.http.get<void>(`${this.base}/session`, { headers }).pipe(
      tap(() => {
        write(key.trim());
        this.key.set(key.trim());
      }),
      catchError((error) => throwError(() => adminMessage(error))),
    );
  }

  logout(): void {
    write(null);
    this.key.set(null);
  }

  list(status: ReportStatus | null, page: number): Observable<AdminReportPage> {
    const params: Record<string, string> = { page: String(page), size: '15' };
    if (status) params['status'] = status;
    return this.guarded(this.http.get<AdminReportPage>(`${this.base}/reports`, { headers: this.headers(), params }));
  }

  map(status: ReportStatus | null, category: IncidentCategory | null): Observable<AdminMapReports> {
    const params: Record<string, string> = {};
    if (status) params['status'] = status;
    if (category) params['category'] = category;
    return this.guarded(
      this.http.get<AdminMapReports>(`${this.base}/reports/map`, { headers: this.headers(), params }),
    );
  }

  evidenceContent(reportId: string, evidenceId: string): Observable<Blob> {
    return this.guarded(
      this.http.get(`${this.base}/reports/${reportId}/evidence/${evidenceId}/content`, {
        headers: this.headers(),
        responseType: 'blob',
      }),
    );
  }

  detail(id: string): Observable<AdminReportDetail> {
    return this.guarded(this.http.get<AdminReportDetail>(`${this.base}/reports/${id}`, { headers: this.headers() }));
  }

  related(id: string): Observable<RelatedReportsResponse> {
    return this.guarded(
      this.http.get<RelatedReportsResponse>(`${this.base}/reports/${id}/related`, { headers: this.headers() }),
    );
  }

  review(id: string, request: ReviewRequest): Observable<AdminReportDetail> {
    return this.guarded(
      this.http.patch<AdminReportDetail>(`${this.base}/reports/${id}/review`, request, { headers: this.headers() }),
    );
  }

  private headers(): HttpHeaders {
    return new HttpHeaders({ 'X-Admin-Key': this.key() ?? '' });
  }

  private guarded<T>(source: Observable<T>): Observable<T> {
    return source.pipe(
      catchError((error) => {
        if (error instanceof HttpErrorResponse && error.status === 401) {
          this.logout();
        }
        return throwError(() => adminMessage(error));
      }),
    );
  }
}

export function adminMessage(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) return 'Ocurrió un error inesperado.';
  if (error.status === 0) return 'No hay conexión con el servidor.';
  if (error.status === 401) return 'La clave es incorrecta o la sesión venció.';
  if (error.status === 503) return 'El panel está deshabilitado: falta configurar ADMIN_API_KEY en el servidor.';
  const detail = (error.error as { message?: string; detail?: string } | null);
  return detail?.message ?? detail?.detail ?? 'No se pudo completar la operación.';
}

function read(): string | null {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function write(value: string | null): void {
  try {
    if (value === null) sessionStorage.removeItem(KEY);
    else sessionStorage.setItem(KEY, value);
  } catch {
    /* sin almacenamiento: la sesión dura mientras la página siga abierta */
  }
}
