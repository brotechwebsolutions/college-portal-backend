package com.collegeportal.repository;

import com.collegeportal.entity.Attendance;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface AttendanceRepository extends JpaRepository<Attendance, Long> {
    boolean existsByStudentIdAndSessionId(Long studentId, Long sessionId);
    List<Attendance> findByStudentIdAndSubjectId(Long studentId, Long subjectId);
    List<Attendance> findBySessionId(Long sessionId);

    // Date-range queries for report generation
    List<Attendance> findByStudentIdAndDateBetweenOrderByDateAsc(Long studentId, LocalDate from, LocalDate to);
    List<Attendance> findByStudentIdAndSubjectIdAndDateBetweenOrderByDateAsc(Long studentId, Long subjectId, LocalDate from, LocalDate to);

    @Query("SELECT COUNT(a) FROM Attendance a WHERE a.student.id = :studentId AND a.subject.id = :subjectId AND a.status = 'PRESENT'")
    long countPresentByStudentAndSubject(Long studentId, Long subjectId);

    @Query("SELECT COUNT(a) FROM Attendance a WHERE a.student.id = :studentId AND a.subject.id = :subjectId")
    long countTotalByStudentAndSubject(Long studentId, Long subjectId);

    // All students attendance for a subject in a date range (for faculty reports)
    @Query("SELECT a FROM Attendance a WHERE a.subject.id = :subjectId AND a.date BETWEEN :from AND :to ORDER BY a.date ASC")
    List<Attendance> findBySubjectIdAndDateBetween(@Param("subjectId") Long subjectId, @Param("from") LocalDate from, @Param("to") LocalDate to);

    /** Student's attendance records for a specific date (all subjects) */
    List<Attendance> findByStudentIdAndDateOrderByTimestampAsc(Long studentId, LocalDate date);

    /** Student's attendance for a specific session */
    Optional<Attendance> findByStudentIdAndSessionId(Long studentId, Long sessionId);

    /** All distinct dates a student has any attendance record */
    @Query("SELECT DISTINCT a.date FROM Attendance a WHERE a.student.id = :studentId AND a.date BETWEEN :from AND :to ORDER BY a.date ASC")
    List<LocalDate> findDistinctDatesByStudentIdAndDateBetween(@Param("studentId") Long studentId, @Param("from") LocalDate from, @Param("to") LocalDate to);
}
