package com.collegeportal.repository;
import com.collegeportal.entity.BookIssue;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface BookIssueRepository extends JpaRepository<BookIssue, Long> {
    List<BookIssue> findByUserId(Long userId);
    List<BookIssue> findByBookIdAndStatus(Long bookId, BookIssue.Status status);
    boolean existsByBookIdAndUserIdAndStatus(Long bookId, Long userId, BookIssue.Status status);
}
