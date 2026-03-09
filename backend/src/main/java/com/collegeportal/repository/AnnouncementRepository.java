package com.collegeportal.repository;

import com.collegeportal.entity.Announcement;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface AnnouncementRepository extends JpaRepository<Announcement, Long> {
    List<Announcement> findByIsGlobalTrueOrderByCreatedAtDesc();
    List<Announcement> findAllByOrderByCreatedAtDesc();
    List<Announcement> findByDepartmentIdOrderByCreatedAtDesc(Long deptId);

    @Query("SELECT a FROM Announcement a WHERE a.isGlobal = true OR a.department.id = :deptId ORDER BY a.createdAt DESC")
    List<Announcement> findGlobalAndDepartmental(Long deptId);
}
