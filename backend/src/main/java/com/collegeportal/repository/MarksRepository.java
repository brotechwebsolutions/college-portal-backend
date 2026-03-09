package com.collegeportal.repository;

import com.collegeportal.entity.Marks;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface MarksRepository extends JpaRepository<Marks, Long> {
    List<Marks> findByStudentId(Long studentId);
    List<Marks> findByStudentIdAndSubjectId(Long studentId, Long subjectId);
    List<Marks> findBySubjectId(Long subjectId);
}
