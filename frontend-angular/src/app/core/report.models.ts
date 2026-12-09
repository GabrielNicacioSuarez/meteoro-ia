export type IncidentCategory =
  | 'FLOODING'
  | 'LANDSLIDE'
  | 'SEWER_OVERFLOW'
  | 'ROAD_BLOCKED'
  | 'INFRASTRUCTURE_DAMAGE'
  | 'PUBLIC_SERVICES_AFFECTED'
  | 'OTHER';

export type IncidentPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type ReportStatus =
  | 'RECEIVED'
  | 'AI_ANALYZED'
  | 'UNDER_REVIEW'
  | 'VERIFIED'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'REJECTED';

export interface GeoPoint {
  latitude: number;
  longitude: number;
}

export interface CreateIncidentRequest {
  description: string;
  occurredAt: string | null;
  location: GeoPoint;
  addressReference: string | null;
}

export interface CreateIncidentResponse {
  reportId: string;
  trackingCode: string;
  status: ReportStatus;
  suggestedCategory: IncidentCategory | null;
  suggestedPriority: IncidentPriority | null;
  aiSummary: string | null;
  aiConfidence: number | null;
  createdAt: string;
  relatedReportsCount: number | null;
}

export interface PublicReportTrackingResponse {
  trackingCode: string;
  status: ReportStatus;
  category: IncidentCategory | null;
  createdAt: string;
  lastUpdatedAt: string;
}

export interface ApiError {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
}
