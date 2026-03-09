package com.collegeportal.repository;

import com.collegeportal.entity.FacultyDetails;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface FacultyDetailsRepository extends JpaRepository<FacultyDetails, Long> {
    Optional<FacultyDetails> findByUserId(Long userId);
    List<FacultyDetails> findByDepartmentId(Long deptId);
}
