package com.collegeportal.repository;

import com.collegeportal.entity.Event;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.time.LocalDate;
import java.util.List;

@Repository
public interface EventRepository extends JpaRepository<Event, Long> {
    // Event has @ManyToOne User createdBy — not `user`
    List<Event> findByCreatedById(Long userId);
    List<Event> findByEventDateAfterOrderByEventDateAsc(LocalDate date);
    List<Event> findByOrderByEventDateDesc();
}
