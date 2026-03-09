package com.collegeportal.entity;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity @Table(name="book_issues") @Data @NoArgsConstructor @AllArgsConstructor @Builder
public class BookIssue {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
    @ManyToOne(fetch=FetchType.EAGER) @JoinColumn(name="book_id",nullable=false)
    @JsonIgnoreProperties({"hibernateLazyInitializer","handler"})
    private Book book;
    @ManyToOne(fetch=FetchType.EAGER) @JoinColumn(name="user_id",nullable=false)
    @JsonIgnoreProperties({"password","tempPassword","profilePicture","profilePicturePending","hibernateLazyInitializer","handler"})
    private User user;
    private LocalDate issueDate;
    private LocalDate dueDate;
    private LocalDate returnDate;
    @Enumerated(EnumType.STRING) @Builder.Default private Status status = Status.ISSUED;
    public enum Status { ISSUED, RETURNED }
}
