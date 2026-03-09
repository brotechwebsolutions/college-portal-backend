package com.collegeportal.repository;
import com.collegeportal.entity.FacultyFeedback;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;
@Repository
public interface FacultyFeedbackRepository extends JpaRepository<FacultyFeedback, Long> {
    List<FacultyFeedback> findByFacultyIdAndAcademicYear(Long facultyId, String year);
    Optional<FacultyFeedback> findByStudentIdAndFacultyIdAndSubjectIdAndAcademicYear(Long s, Long f, Long sub, String y);
    List<FacultyFeedback> findByStudentIdAndAcademicYear(Long studentId, String year);
    boolean existsByStudentIdAndFacultyIdAndSubjectIdAndAcademicYear(Long s, Long f, Long sub, String y);
    @Query("SELECT AVG(fb.ratingOverall) FROM FacultyFeedback fb WHERE fb.faculty.id = :fid AND fb.academicYear = :yr")
    Double avgOverallByFacultyAndYear(@Param("fid") Long fid, @Param("yr") String yr);
}
