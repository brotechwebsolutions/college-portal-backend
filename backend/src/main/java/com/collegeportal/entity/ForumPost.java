package com.collegeportal.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import java.time.LocalDateTime;

@Entity @Table(name = "forum_posts")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class ForumPost {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    @Column(length = 5000, nullable = false)
    private String body;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private Category category = Category.GENERAL;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "author_id", nullable = false)
    @JsonIgnoreProperties({"password","tempPassword","profilePicture","profilePicturePending","hibernateLazyInitializer","handler"})
    private User author;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "subject_id")
    @JsonIgnoreProperties({"department","hibernateLazyInitializer","handler"})
    private Subject subject;

    @Column(name = "upvotes") @Builder.Default
    private int upvotes = 0;

    @Column(name = "is_pinned") @Builder.Default
    private boolean isPinned = false;

    @Column(name = "is_resolved") @Builder.Default
    private boolean isResolved = false;

    @CreationTimestamp @Column(name = "created_at")
    private LocalDateTime createdAt;

    public enum Category { GENERAL, DOUBT, RESOURCE, ANNOUNCEMENT, FEEDBACK }
}
