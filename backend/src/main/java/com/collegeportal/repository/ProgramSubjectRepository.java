package com.collegeportal.repository;

import com.collegeportal.entity.ProgramSubject;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface ProgramSubjectRepository extends JpaRepository<ProgramSubject, Long> {
    List<ProgramSubject> findByProgramId(Long programId);
    List<ProgramSubject> findByProgramIdAndSemester(Long programId, int semester);
    List<ProgramSubject> findByProgramIdAndSemesterAndIsActiveTrue(Long programId, int semester);
    List<ProgramSubject> findBySubjectId(Long subjectId);
    boolean existsByProgramIdAndSubjectId(Long programId, Long subjectId);
    Optional<ProgramSubject> findByProgramIdAndSubjectId(Long programId, Long subjectId);
    void deleteByProgramIdAndSubjectId(Long programId, Long subjectId);
}
