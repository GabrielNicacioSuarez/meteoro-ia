import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import {
  ApiError,
  CreateIncidentRequest,
  CreateIncidentResponse,
  PublicReportTrackingResponse,
} from './report.models';

@Injectable({ providedIn: 'root' })
export class ReportApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1';

  createReport(request: CreateIncidentRequest): Observable<CreateIncidentResponse> {
    return this.http
      .post<CreateIncidentResponse>(`${this.baseUrl}/reports`, request)
      .pipe(catchError((error) => throwError(() => toUserMessage(error, 'create'))));
  }

  getTracking(code: string): Observable<PublicReportTrackingResponse> {
    return this.http
      .get<PublicReportTrackingResponse>(`${this.baseUrl}/public/reports/${encodeURIComponent(code)}`)
      .pipe(catchError((error) => throwError(() => toUserMessage(error, 'tracking'))));
  }
}

export function toUserMessage(error: unknown, operation: 'create' | 'tracking'): string {
  if (!(error instanceof HttpErrorResponse)) {
    return 'Ocurrió un error inesperado. Intenta de nuevo.';
  }
  if (error.status === 0) {
    return operation === 'create'
      ? 'No hay conexión con el servidor. Tu borrador sigue guardado en este equipo; vuelve a enviarlo cuando tengas señal.'
      : 'No hay conexión con el servidor. Revisa tu señal e intenta de nuevo.';
  }
  if (error.status === 404 && operation === 'tracking') {
    return 'No encontramos un reporte con ese código. Revisa que tenga 12 caracteres.';
  }
  if (error.status === 400) {
    const body = error.error as Partial<ApiError> | null;
    return body?.message ? `Revisa los datos: ${body.message}` : 'Revisa los datos del formulario.';
  }
  return 'El servidor no pudo completar la solicitud. Intenta de nuevo en unos minutos.';
}
