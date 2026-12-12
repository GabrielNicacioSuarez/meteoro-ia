package pe.cibertec.meteoro.report.service;

import pe.cibertec.meteoro.ai.dto.IncidentAIClassification;
import pe.cibertec.meteoro.ai.service.IncidentAIService;
import pe.cibertec.meteoro.report.domain.IncidentReport;
import pe.cibertec.meteoro.report.dto.CreateIncidentRequest;
import pe.cibertec.meteoro.report.dto.CreateIncidentResponse;
import pe.cibertec.meteoro.report.dto.PublicReportTrackingResponse;
import pe.cibertec.meteoro.report.repository.IncidentReportRepository;
import pe.cibertec.meteoro.similarity.service.RelatedReportService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class IncidentReportService {

    private static final Logger log = LoggerFactory.getLogger(IncidentReportService.class);

    private final IncidentReportRepository repository;
    private final TrackingCodeGenerator trackingCodeGenerator;
    private final IncidentAIService incidentAIService;
    private final RelatedReportService relatedReportService;

    public IncidentReportService(
            IncidentReportRepository repository,
            TrackingCodeGenerator trackingCodeGenerator,
            IncidentAIService incidentAIService,
            RelatedReportService relatedReportService
    ) {
        this.repository = repository;
        this.trackingCodeGenerator = trackingCodeGenerator;
        this.incidentAIService = incidentAIService;
        this.relatedReportService = relatedReportService;
    }

    /**
     * Sin @Transactional a propósito: cada save() confirma su propia transacción.
     * Así el reporte queda guardado antes de llamar a Ollama, no se mantiene abierta
     * una conexión a la base durante la inferencia y un fallo de IA no revierte el registro.
     */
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

        // The report is persisted even if the local AI service is unavailable.
        // For the hackathon prototype the analysis is synchronous; it can be moved
        // to a background task once the end-to-end flow has been validated.
        IncidentAIClassification classification = null;
        try {
            classification = incidentAIService.classify(saved.getDescription());
        } catch (Exception exception) {
            log.warn(
                    "No se pudo clasificar el reporte {} con Ollama. El reporte queda en RECEIVED: {}",
                    saved.getId(),
                    exception.getMessage()
            );
        }

        if (classification != null) {
            saved.applyAiClassification(
                    classification.category(),
                    classification.priority(),
                    classification.summary(),
                    classification.confidence(),
                    incidentAIService.modelName()
            );
            saved = repository.save(saved);
        }

        Integer relatedReportsCount = indexAndCountRelated(saved);

        return new CreateIncidentResponse(
                saved.getId(),
                saved.getTrackingCode(),
                saved.getStatus(),
                saved.getSuggestedCategory(),
                saved.getSuggestedPriority(),
                saved.getAiSummary(),
                saved.getAiConfidence(),
                saved.getCreatedAt(),
                relatedReportsCount
        );
    }

    /**
     * Genera el embedding con BGE-M3 y cuenta posibles reportes relacionados.
     * Devuelve null si el servicio de embeddings no está disponible; el reporte se conserva igual.
     */
    private Integer indexAndCountRelated(IncidentReport report) {
        try {
            double[] vector = relatedReportService.indexReport(report.getId(), report.getDescription());
            return relatedReportService.findRelated(report.getId(), vector).size();
        } catch (Exception exception) {
            log.warn(
                    "No se pudo generar el embedding del reporte {}. Se podrá generar luego con el backfill: {}",
                    report.getId(),
                    exception.getMessage()
            );
            return null;
        }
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
                report.getUpdatedAt(),
                report.getPublicMessage()
        );
    }

    private String normalizeOptionalText(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
