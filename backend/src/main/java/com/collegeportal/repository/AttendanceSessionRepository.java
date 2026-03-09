package com.collegeportal.repository;

import com.collegeportal.entity.AttendanceSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface AttendanceSessionRepository extends JpaRepository<AttendanceSession, Long> {
    Optional<AttendanceSession> findByQrToken(String qrToken);
    List<AttendanceSession> findByFacultyIdOrderByStartTimeDesc(Long facultyId);
    List<AttendanceSession> findBySubjectIdOrderByStartTimeDesc(Long subjectId);

    /** All sessions that started on a specific calendar date */
    @Query("SELECT s FROM AttendanceSession s WHERE s.startTime >= :dayStart AND s.startTime < :dayEnd ORDER BY s.startTime ASC")
    List<AttendanceSession> findByDate(@Param("dayStart") LocalDateTime dayStart, @Param("dayEnd") LocalDateTime dayEnd);

    /** Sessions for a specific subject on a date */
    @Query("SELECT s FROM AttendanceSession s WHERE s.subject.id = :subjectId AND s.startTime >= :dayStart AND s.startTime < :dayEnd ORDER BY s.startTime ASC")
    List<AttendanceSession> findBySubjectIdAndDate(@Param("subjectId") Long subjectId, @Param("dayStart") LocalDateTime dayStart, @Param("dayEnd") LocalDateTime dayEnd);
}
