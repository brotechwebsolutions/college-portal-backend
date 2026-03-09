package com.collegeportal.repository;
import com.collegeportal.entity.ForumPost;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ForumPostRepository extends JpaRepository<ForumPost, Long> {
    List<ForumPost> findAllByOrderByIsPinnedDescCreatedAtDesc();
    List<ForumPost> findByCategoryOrderByCreatedAtDesc(ForumPost.Category category);
    List<ForumPost> findBySubjectIdOrderByCreatedAtDesc(Long subjectId);
    List<ForumPost> findByAuthorIdOrderByCreatedAtDesc(Long authorId);
    long countByIsResolvedFalse();
}
