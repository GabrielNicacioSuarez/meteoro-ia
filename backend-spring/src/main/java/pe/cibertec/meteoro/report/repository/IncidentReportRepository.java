package pe.cibertec.meteoro.report.repository;

import pe.cibertec.meteoro.report.domain.IncidentReport;
import pe.cibertec.meteoro.report.domain.ReportStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface IncidentReportRepository extends JpaRepository<IncidentReport, UUID> {

    Optional<IncidentReport> findByTrackingCode(String trackingCode);

    Page<IncidentReport> findByStatus(ReportStatus status, Pageable pageable);

    long countByStatus(ReportStatus status);
}
