package com.collegeportal.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import java.time.LocalDateTime;

@Entity @Table(name = "grievances")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class Grievance {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "submitted_by", nullable = false)
    @JsonIgnoreProperties({"password","tempPassword","profilePicture","profilePicturePending","hibernateLazyInitializer","handler"})
    private User submittedBy;

    @Column(nullable = false)
    private String title;

    @Column(length = 5000, nullable = false)
    private String description;

    @Column(nullable = false)
    private String category;       // ACADEMIC, FACILITY, HARASSMENT, ADMINISTRATION, OTHER

    @Column(nullable = false)
    private String priority;       // LOW, MEDIUM, HIGH, URGENT

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private GrievanceStatus status = GrievanceStatus.OPEN;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "assigned_to")
    @JsonIgnoreProperties({"password","tempPassword","profilePicture","profilePicturePending","hibernateLazyInitializer","handler"})
    private User assignedTo;

    @Column(name = "resolution_note", length = 3000)
    private String resolutionNote;

    @Column(name = "ticket_number", unique = true)
    private String ticketNumber;   // GRV-2026-0001

    @CreationTimestamp @Column(name = "created_at")
    private LocalDateTime createdAt;

    @UpdateTimestamp @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public enum GrievanceStatus { OPEN, IN_PROGRESS, RESOLVED, CLOSED, REJECTED }
}
