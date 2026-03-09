package com.collegeportal.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import java.time.LocalDateTime;

@Entity @Table(name = "faculty_feedback",
    uniqueConstraints = @UniqueConstraint(columnNames = {"student_id","faculty_id","subject_id","academic_year"}))
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class FacultyFeedback {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "student_id", nullable = false)
    @JsonIgnoreProperties({"password","tempPassword","profilePicture","profilePicturePending","hibernateLazyInitializer","handler"})
    private User student;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "faculty_id", nullable = false)
    @JsonIgnoreProperties({"password","tempPassword","profilePicture","profilePicturePending","hibernateLazyInitializer","handler"})
    private User faculty;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "subject_id", nullable = false)
    @JsonIgnoreProperties({"department","hibernateLazyInitializer","handler"})
    private Subject subject;

    // Ratings 1–5 for each dimension
    @Column(name = "rating_teaching")      private int ratingTeaching;
    @Column(name = "rating_knowledge")     private int ratingKnowledge;
    @Column(name = "rating_communication") private int ratingCommunication;
    @Column(name = "rating_availability")  private int ratingAvailability;
    @Column(name = "rating_overall")       private int ratingOverall;

    @Column(length = 2000)
    private String comments;

    @Column(name = "academic_year")
    private String academicYear;   // "2025-26"

    @Column(name = "is_anonymous") @Builder.Default
    private boolean isAnonymous = true;

    @CreationTimestamp @Column(name = "created_at")
    private LocalDateTime createdAt;
}
