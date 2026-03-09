package com.collegeportal.repository;

import com.collegeportal.entity.ExamSchedule;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ExamScheduleRepository extends JpaRepository<ExamSchedule, Long> {
    List<ExamSchedule> findByDepartmentIdOrderByExamDateAsc(Long departmentId);
    List<ExamSchedule> findByDepartmentIdAndSemesterOrderByExamDateAsc(Long departmentId, Integer semester);
    List<ExamSchedule> findByIsPublishedTrueOrderByExamDateAsc();

    @Query("SELECT e FROM ExamSchedule e WHERE e.department.id = :deptId AND e.semester = :sem AND e.isPublished = true ORDER BY e.examDate ASC")
    List<ExamSchedule> findPublishedByDeptAndSemester(@Param("deptId") Long deptId, @Param("sem") Integer sem);
}
