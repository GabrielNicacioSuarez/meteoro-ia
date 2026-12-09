package pe.cibertec.meteoro.report.repository;

import pe.cibertec.meteoro.report.domain.IncidentReport;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface IncidentReportRepository extends JpaRepository<IncidentReport, UUID> {

    Optional<IncidentReport> findByTrackingCode(String trackingCode);
}
