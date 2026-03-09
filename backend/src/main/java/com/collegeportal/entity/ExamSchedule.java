package com.collegeportal.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "exam_schedules")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class ExamSchedule {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;           // e.g. "Mid-Semester Examination – Nov 2026"

    @Column(name = "exam_type", nullable = false)
    private String examType;        // MIDTERM | FINAL | INTERNAL | PRACTICAL

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "subject_id")
    @JsonIgnoreProperties({"department","hibernateLazyInitializer","handler"})
    private Subject subject;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "department_id")
    @JsonIgnoreProperties({"hod","hibernateLazyInitializer","handler"})
    private Department department;

    @Column(name = "exam_date", nullable = false)
    private LocalDate examDate;

    @Column(name = "start_time")
    private String startTime;       // "09:00"

    @Column(name = "end_time")
    private String endTime;         // "12:00"

    @Column(name = "hall_number")
    private String hallNumber;

    private Integer semester;
    private String section;

    @Column(name = "max_marks")
    private Integer maxMarks;

    @Column(name = "is_published")
    @Builder.Default
    private boolean isPublished = false;

    @CreationTimestamp
    @Column(name = "created_at")
    private LocalDateTime createdAt;
}
