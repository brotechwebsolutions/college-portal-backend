package com.collegeportal.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "events")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Event {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    @Column(length = 3000)
    private String description;

    private String eventType;

    private LocalDate eventDate;
    private LocalDate endDate;
    private String venue;

    // Named `important` (not `isImportant`) so Lombok @Data generates isImportant() getter/setImportant()
    @Column(name = "is_important")
    @Builder.Default
    private boolean important = false;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "created_by")
    @com.fasterxml.jackson.annotation.JsonIgnoreProperties({"password","tempPassword","profilePicture","profilePicturePending","hibernateLazyInitializer","handler"})
    private User createdBy;

    @CreationTimestamp
    private LocalDateTime createdAt;
}
