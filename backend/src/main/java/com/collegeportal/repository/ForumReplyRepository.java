package com.collegeportal.repository;
import com.collegeportal.entity.ForumReply;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ForumReplyRepository extends JpaRepository<ForumReply, Long> {
    List<ForumReply> findByPostIdOrderByIsAcceptedDescCreatedAtAsc(Long postId);
    long countByPostId(Long postId);
}
