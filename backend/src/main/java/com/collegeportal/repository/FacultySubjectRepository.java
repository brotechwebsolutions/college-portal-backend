package com.collegeportal.repository;

import com.collegeportal.entity.FacultySubject;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface FacultySubjectRepository extends JpaRepository<FacultySubject, Long> {
    List<FacultySubject> findByFacultyId(Long facultyId);
    List<FacultySubject> findBySubjectId(Long subjectId);
    Optional<FacultySubject> findByFacultyIdAndSubjectId(Long facultyId, Long subjectId);
    boolean existsByFacultyIdAndSubjectId(Long facultyId, Long subjectId);
    void deleteByFacultyId(Long facultyId);
    void deleteBySubjectId(Long subjectId);
}
