package com.collegeportal.repository;
import com.collegeportal.entity.CertificateRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
@Repository
public interface CertificateRequestRepository extends JpaRepository<CertificateRequest, Long> {
    List<CertificateRequest> findByStudentIdOrderByCreatedAtDesc(Long studentId);
    List<CertificateRequest> findAllByOrderByCreatedAtDesc();
    List<CertificateRequest> findByStatusOrderByCreatedAtDesc(CertificateRequest.CertStatus status);
    long countByStatus(CertificateRequest.CertStatus status);
}
