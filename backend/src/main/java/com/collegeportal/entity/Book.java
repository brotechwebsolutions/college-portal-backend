package com.collegeportal.entity;
import jakarta.persistence.*;
import lombok.*;

@Entity @Table(name="books") @Data @NoArgsConstructor @AllArgsConstructor @Builder
public class Book {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
    @Column(nullable=false) private String title;
    @Column(nullable=false) private String author;
    private String isbn;
    private String category;
    private String publisher;
    private Integer year;
    @Builder.Default private int totalCopies = 1;
    @Builder.Default private int availableCopies = 1;
}
