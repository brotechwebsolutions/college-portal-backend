package com.collegeportal.controller;

import com.collegeportal.dto.response.ApiResponse;
import com.collegeportal.entity.*;
import com.collegeportal.repository.*;
import com.collegeportal.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/forum")
@RequiredArgsConstructor
public class ForumController {

    private final ForumPostRepository postRepo;
    private final ForumReplyRepository replyRepo;
    private final UserRepository userRepo;
    private final SubjectRepository subjectRepo;
    private final AuthService authService;

    // ── Posts ──────────────────────────────────────────────────────────────────

    @GetMapping("/posts")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getPosts(
            @RequestParam(required = false) String category) {
        List<ForumPost> posts = category != null && !category.equals("ALL")
                ? postRepo.findByCategoryOrderByCreatedAtDesc(ForumPost.Category.valueOf(category))
                : postRepo.findAllByOrderByIsPinnedDescCreatedAtDesc();

        List<Map<String, Object>> result = posts.stream().map(p -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", p.getId());
            m.put("title", p.getTitle());
            m.put("body", p.getBody());
            m.put("category", p.getCategory());
            m.put("author", p.getAuthor());
            m.put("subject", p.getSubject());
            m.put("upvotes", p.getUpvotes());
            m.put("isPinned", p.isPinned());
            m.put("isResolved", p.isResolved());
            m.put("createdAt", p.getCreatedAt());
            m.put("replyCount", replyRepo.countByPostId(p.getId()));
            return m;
        }).toList();
        return ResponseEntity.ok(ApiResponse.success(result));
    }

    @GetMapping("/posts/{id}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getPost(@PathVariable Long id) {
        ForumPost p = postRepo.findById(id).orElseThrow();
        List<ForumReply> replies = replyRepo.findByPostIdOrderByIsAcceptedDescCreatedAtAsc(id);
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", p.getId()); m.put("title", p.getTitle()); m.put("body", p.getBody());
        m.put("category", p.getCategory()); m.put("author", p.getAuthor());
        m.put("subject", p.getSubject()); m.put("upvotes", p.getUpvotes());
        m.put("isPinned", p.isPinned()); m.put("isResolved", p.isResolved());
        m.put("createdAt", p.getCreatedAt()); m.put("replies", replies);
        return ResponseEntity.ok(ApiResponse.success(m));
    }

    @PostMapping("/posts")
    public ResponseEntity<ApiResponse<ForumPost>> createPost(@RequestBody Map<String, Object> body) {
        Long userId = authService.getCurrentUserId();
        User author = userRepo.findById(userId).orElseThrow();
        ForumPost post = ForumPost.builder()
                .title(String.valueOf(body.get("title")))
                .body(String.valueOf(body.get("body")))
                .category(ForumPost.Category.valueOf(String.valueOf(body.getOrDefault("category","GENERAL"))))
                .author(author)
                .build();
        if (body.get("subjectId") != null)
            subjectRepo.findById(((Number)body.get("subjectId")).longValue()).ifPresent(post::setSubject);
        return ResponseEntity.ok(ApiResponse.success(postRepo.save(post)));
    }

    @PostMapping("/posts/{id}/upvote")
    public ResponseEntity<ApiResponse<ForumPost>> upvote(@PathVariable Long id) {
        ForumPost p = postRepo.findById(id).orElseThrow();
        p.setUpvotes(p.getUpvotes() + 1);
        return ResponseEntity.ok(ApiResponse.success(postRepo.save(p)));
    }

    @PostMapping("/posts/{id}/resolve")
    public ResponseEntity<ApiResponse<ForumPost>> resolve(@PathVariable Long id) {
        ForumPost p = postRepo.findById(id).orElseThrow();
        p.setResolved(!p.isResolved());
        return ResponseEntity.ok(ApiResponse.success(postRepo.save(p)));
    }

    @PostMapping("/posts/{id}/pin")
    @PreAuthorize("hasAnyRole('ADMIN','HOD','FACULTY')")
    public ResponseEntity<ApiResponse<ForumPost>> pin(@PathVariable Long id) {
        ForumPost p = postRepo.findById(id).orElseThrow();
        p.setPinned(!p.isPinned());
        return ResponseEntity.ok(ApiResponse.success(postRepo.save(p)));
    }

    @DeleteMapping("/posts/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<?>> deletePost(@PathVariable Long id) {
        postRepo.deleteById(id);
        return ResponseEntity.ok(ApiResponse.success("Deleted", null));
    }

    // ── Replies ────────────────────────────────────────────────────────────────

    @PostMapping("/posts/{postId}/replies")
    public ResponseEntity<ApiResponse<ForumReply>> addReply(
            @PathVariable Long postId, @RequestBody Map<String, Object> body) {
        Long userId = authService.getCurrentUserId();
        User author = userRepo.findById(userId).orElseThrow();
        ForumPost post = postRepo.findById(postId).orElseThrow();
        ForumReply reply = ForumReply.builder()
                .post(post).body(String.valueOf(body.get("body"))).author(author).build();
        return ResponseEntity.ok(ApiResponse.success(replyRepo.save(reply)));
    }

    @PostMapping("/replies/{id}/accept")
    public ResponseEntity<ApiResponse<ForumReply>> acceptReply(@PathVariable Long id) {
        ForumReply r = replyRepo.findById(id).orElseThrow();
        r.setAccepted(!r.isAccepted());
        return ResponseEntity.ok(ApiResponse.success(replyRepo.save(r)));
    }

    @PostMapping("/replies/{id}/upvote")
    public ResponseEntity<ApiResponse<ForumReply>> upvoteReply(@PathVariable Long id) {
        ForumReply r = replyRepo.findById(id).orElseThrow();
        r.setUpvotes(r.getUpvotes() + 1);
        return ResponseEntity.ok(ApiResponse.success(replyRepo.save(r)));
    }

    @DeleteMapping("/replies/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<?>> deleteReply(@PathVariable Long id) {
        replyRepo.deleteById(id);
        return ResponseEntity.ok(ApiResponse.success("Deleted", null));
    }
}
