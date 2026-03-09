package com.collegeportal.repository;
import com.collegeportal.entity.HostelAllocation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;
@Repository
public interface HostelAllocationRepository extends JpaRepository<HostelAllocation, Long> {
    Optional<HostelAllocation> findByStudentIdAndStatus(Long studentId, HostelAllocation.AllocationStatus status);
    List<HostelAllocation> findByRoomIdAndStatus(Long roomId, HostelAllocation.AllocationStatus status);
    List<HostelAllocation> findAllByOrderByCreatedAtDesc();
    long countByRoomIdAndStatus(Long roomId, HostelAllocation.AllocationStatus status);
}
