package com.collegeportal.repository;

import com.collegeportal.entity.Book;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface BookRepository extends JpaRepository<Book, Long> {
    // Book has no user association — findByUserId was invalid and removed.
    // Use BookIssueRepository to find books issued to a user.
    List<Book> findByCategory(String category);
    List<Book> findByAvailableCopiesGreaterThan(int copies);
}
