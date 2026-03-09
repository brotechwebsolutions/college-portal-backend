package com.collegeportal.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import java.time.LocalDateTime;

@Entity @Table(name = "certificate_requests")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class CertificateRequest {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "student_id", nullable = false)
    @JsonIgnoreProperties({"password","tempPassword","profilePicture","profilePicturePending","hibernateLazyInitializer","handler"})
    private User student;

    @Column(name = "cert_type", nullable = false)
    private String certType;       // BONAFIDE, TRANSFER, CHARACTER, MIGRATION, PROVISIONAL

    @Column(name = "purpose", length = 1000)
    private String purpose;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private CertStatus status = CertStatus.PENDING;

    @Column(name = "request_number", unique = true)
    private String requestNumber;  // CERT-2026-0001

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "approved_by")
    @JsonIgnoreProperties({"password","tempPassword","profilePicture","profilePicturePending","hibernateLazyInitializer","handler"})
    private User approvedBy;

    @Column(name = "admin_remarks", length = 1000)
    private String adminRemarks;

    @Column(name = "ready_date")
    private java.time.LocalDate readyDate;

    @Column(name = "copies_required") @Builder.Default
    private int copiesRequired = 1;

    @CreationTimestamp @Column(name = "created_at")
    private LocalDateTime createdAt;

    @UpdateTimestamp @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public enum CertStatus { PENDING, PROCESSING, READY, DELIVERED, REJECTED }
}
