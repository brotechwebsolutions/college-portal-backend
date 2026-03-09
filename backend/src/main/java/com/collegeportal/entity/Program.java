package com.collegeportal.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import java.time.LocalDateTime;

@Entity
@Table(name = "programs")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Program {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String name;          // e.g. "B.Tech Computer Science"

    @Column(nullable = false, unique = true)
    private String code;          // e.g. "BTCSE"

    private String description;

    @Column(nullable = false)
    private int totalSemesters;   // e.g. 8 for B.Tech, 6 for BBA

    private String duration;      // e.g. "4 Years"

    @Builder.Default
    private boolean isActive = true;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "department_id")
    @com.fasterxml.jackson.annotation.JsonIgnoreProperties({"hod","hibernateLazyInitializer","handler"})
    private Department department;

    @CreationTimestamp
    private LocalDateTime createdAt;
}
