package com.collegeportal.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import java.time.LocalDateTime;

/**
 * Tracks which elective subjects a student has personally chosen.
 */
@Entity
@Table(name = "student_electives",
       uniqueConstraints = @UniqueConstraint(columnNames = {"student_id","program_subject_id"}))
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StudentElective {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "student_id", nullable = false)
    @JsonIgnoreProperties({"password","tempPassword","profilePicture","profilePicturePending","hibernateLazyInitializer","handler"})
    private User student;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "program_subject_id", nullable = false)
    private ProgramSubject programSubject;

    @CreationTimestamp
    private LocalDateTime enrolledAt;
}
