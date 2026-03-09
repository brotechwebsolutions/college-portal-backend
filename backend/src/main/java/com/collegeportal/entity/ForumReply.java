package com.collegeportal.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import java.time.LocalDateTime;

@Entity @Table(name = "forum_replies")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class ForumReply {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "post_id", nullable = false)
    @JsonIgnoreProperties({"body","author","subject","hibernateLazyInitializer","handler"})
    private ForumPost post;

    @Column(length = 3000, nullable = false)
    private String body;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "author_id", nullable = false)
    @JsonIgnoreProperties({"password","tempPassword","profilePicture","profilePicturePending","hibernateLazyInitializer","handler"})
    private User author;

    @Column(name = "is_accepted") @Builder.Default
    private boolean isAccepted = false;

    @Column(name = "upvotes") @Builder.Default
    private int upvotes = 0;

    @CreationTimestamp @Column(name = "created_at")
    private LocalDateTime createdAt;
}
