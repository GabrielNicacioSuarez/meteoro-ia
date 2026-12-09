package pe.cibertec.meteoro.report.service;

import pe.cibertec.meteoro.report.domain.IncidentReport;
import pe.cibertec.meteoro.report.dto.CreateIncidentRequest;
import pe.cibertec.meteoro.report.dto.CreateIncidentResponse;
import pe.cibertec.meteoro.report.dto.PublicReportTrackingResponse;
import pe.cibertec.meteoro.report.repository.IncidentReportRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class IncidentReportService {

    private final IncidentReportRepository repository;
    private final TrackingCodeGenerator trackingCodeGenerator;

    public IncidentReportService(
            IncidentReportRepository repository,
            TrackingCodeGenerator trackingCodeGenerator
    ) {
        this.repository = repository;
        this.trackingCodeGenerator = trackingCodeGenerator;
    }

    @Transactional
    public CreateIncidentResponse create(CreateIncidentRequest request) {
        IncidentReport report = new IncidentReport(
                trackingCodeGenerator.generate(),
                request.description().trim(),
                request.occurredAt(),
                request.location().latitude(),
                request.location().longitude(),
                normalizeOptionalText(request.addressReference())
        );

        IncidentReport saved = repository.save(report);

        return new CreateIncidentResponse(
                saved.getId(),
                saved.getTrackingCode(),
                saved.getStatus(),
                saved.getCreatedAt()
        );
    }

    @Transactional(readOnly = true)
    public PublicReportTrackingResponse findPublicTracking(String trackingCode) {
        IncidentReport report = repository.findByTrackingCode(trackingCode)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No se encontró un reporte con ese código de seguimiento"
                ));

        return new PublicReportTrackingResponse(
                report.getTrackingCode(),
                report.getStatus(),
                report.getDisplayCategory(),
                report.getCreatedAt(),
                report.getUpdatedAt()
        );
    }

    private String normalizeOptionalText(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
