package com.collegeportal.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import java.time.LocalDateTime;

@Entity
@Table(name = "users")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    @JsonIgnore
    private String password;

    @Column(nullable = false)
    private String name;

    private String phone;
    private String address;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    @Builder.Default
    private boolean isFirstLogin = true;

    @Builder.Default
    private boolean isActive = true;

    @Column(name = "temp_password")
    @JsonIgnore
    private String tempPassword;

    @Column(name = "profile_picture", columnDefinition = "LONGTEXT")
    private String profilePicture;

    @Column(name = "profile_picture_pending", columnDefinition = "LONGTEXT")
    @JsonIgnore
    private String profilePicturePending;

    @CreationTimestamp
    private LocalDateTime createdAt;

    public enum Role { ADMIN, HOD, FACULTY, STUDENT }
}
