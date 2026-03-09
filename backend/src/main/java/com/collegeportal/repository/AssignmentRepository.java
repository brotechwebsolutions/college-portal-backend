package com.collegeportal.repository;

import com.collegeportal.entity.Assignment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface AssignmentRepository extends JpaRepository<Assignment, Long> {
    // Use createdBy_Id (matches @ManyToOne private User createdBy)
    List<Assignment> findByCreatedById(Long userId);
}
