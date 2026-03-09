package com.collegeportal.repository;

import com.collegeportal.entity.StudentDetails;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface StudentDetailsRepository extends JpaRepository<StudentDetails, Long> {
    Optional<StudentDetails> findByUserId(Long userId);
    List<StudentDetails> findByDepartmentId(Long deptId);
    List<StudentDetails> findByDepartmentIdAndSemester(Long deptId, int semester);
}
