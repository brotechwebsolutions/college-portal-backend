package com.collegeportal.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import java.time.LocalDateTime;

/**
 * Maps a Subject to a specific Semester within a Program.
 * e.g. B.Tech CSE → Semester 2 → Data Structures (CORE)
 */
@Entity
@Table(name = "program_subjects",
       uniqueConstraints = @UniqueConstraint(columnNames = {"program_id","subject_id"}))
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProgramSubject {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "program_id", nullable = false)
    @JsonIgnoreProperties({"department","hibernateLazyInitializer","handler"})
    private Program program;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "subject_id", nullable = false)
    @JsonIgnoreProperties({"department","hibernateLazyInitializer","handler"})
    private Subject subject;

    @Column(nullable = false)
    private int semester;   // which semester this subject is taught in

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private SubjectType subjectType = SubjectType.CORE;

    @Builder.Default
    private boolean isActive = true;

    @CreationTimestamp
    private LocalDateTime mappedAt;

    public enum SubjectType { CORE, LAB, ELECTIVE }
}
