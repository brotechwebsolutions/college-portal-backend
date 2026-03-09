package com.collegeportal.repository;
import com.collegeportal.entity.Grievance;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
@Repository
public interface GrievanceRepository extends JpaRepository<Grievance, Long> {
    List<Grievance> findBySubmittedByIdOrderByCreatedAtDesc(Long userId);
    List<Grievance> findAllByOrderByCreatedAtDesc();
    List<Grievance> findByStatusOrderByCreatedAtDesc(Grievance.GrievanceStatus status);
    long countByStatus(Grievance.GrievanceStatus status);
}
