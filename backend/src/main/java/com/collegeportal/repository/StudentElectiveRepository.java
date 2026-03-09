package com.collegeportal.repository;

import com.collegeportal.entity.StudentElective;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface StudentElectiveRepository extends JpaRepository<StudentElective, Long> {
    List<StudentElective> findByStudentId(Long studentId);
    Optional<StudentElective> findByStudentIdAndProgramSubjectId(Long studentId, Long programSubjectId);
    boolean existsByStudentIdAndProgramSubjectId(Long studentId, Long programSubjectId);
    void deleteByStudentIdAndProgramSubjectId(Long studentId, Long programSubjectId);
}
