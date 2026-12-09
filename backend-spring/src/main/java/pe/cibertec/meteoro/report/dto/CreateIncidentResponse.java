package pe.cibertec.meteoro.report.dto;

import pe.cibertec.meteoro.report.domain.ReportStatus;

import java.time.OffsetDateTime;
import java.util.UUID;

public record CreateIncidentResponse(
        UUID reportId,
        String trackingCode,
        ReportStatus status,
        OffsetDateTime createdAt
) {
}
