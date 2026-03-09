package com.collegeportal.controller;

import com.collegeportal.dto.response.ApiResponse;
import com.collegeportal.entity.*;
import com.collegeportal.repository.*;
import com.collegeportal.service.AuthService;
import lombok.*;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/assignments")
@RequiredArgsConstructor
public class AssignmentController {

    private final AssignmentRepository aRepo;
    private final AssignmentSubmissionRepository subRepo;
    private final SubjectRepository subjRepo;
    private final UserRepository userRepo;
    private final AuthService auth;

    /**
     * Faculty: get only assignments created by this faculty member.
     * Uses findByCreatedById — matches @ManyToOne User createdBy in Assignment entity.
     */
    @GetMapping("/faculty")
    public ResponseEntity<ApiResponse<List<Map<String,Object>>>> getFacultyAssignments() {
        Long uid = auth.getCurrentUserId();
        List<Map<String,Object>> result = aRepo.findByCreatedById(uid).stream()
            .map(a -> {
                Map<String,Object> m = toMap(a);
                m.put("submissionCount", subRepo.findByAssignmentId(a.getId()).size());
                return m;
            })
            .collect(Collectors.toList());
        return ResponseEntity.ok(ApiResponse.success(result));
    }

    /**
     * Student: get all assignments with submitted flag.
     */
    @GetMapping("/my")
    public ResponseEntity<ApiResponse<List<Map<String,Object>>>> getMyAssignments() {
        Long uid = auth.getCurrentUserId();
        List<Map<String,Object>> result = aRepo.findAll().stream()
            .map(a -> {
                Map<String,Object> m = toMap(a);
                m.put("submitted", subRepo.existsByAssignmentIdAndStudentId(a.getId(), uid));
                return m;
            })
            .collect(Collectors.toList());
        return ResponseEntity.ok(ApiResponse.success(result));
    }

    /**
     * Generic: returns all assignments, with role-appropriate metadata.
     */
    @GetMapping
    public ResponseEntity<ApiResponse<List<Map<String,Object>>>> getAll() {
        Long uid = auth.getCurrentUserId();
        User u = userRepo.findById(uid).orElseThrow();
        List<Map<String,Object>> result = aRepo.findAll().stream()
            .map(a -> {
                Map<String,Object> m = toMap(a);
                if (u.getRole() == User.Role.STUDENT) {
                    m.put("submitted", subRepo.existsByAssignmentIdAndStudentId(a.getId(), uid));
                } else {
                    m.put("submissionCount", subRepo.findByAssignmentId(a.getId()).size());
                }
                return m;
            })
            .collect(Collectors.toList());
        return ResponseEntity.ok(ApiResponse.success(result));
    }

    /**
     * Faculty/Admin: create a new assignment.
     */
    @PostMapping
    public ResponseEntity<ApiResponse<Map<String,Object>>> create(@RequestBody Map<String,Object> body) {
        if (body.get("subjectId") == null) {
            return ResponseEntity.badRequest().body(ApiResponse.error("subjectId is required"));
        }
        Subject subj = subjRepo.findById(Long.parseLong(body.get("subjectId").toString()))
                .orElseThrow(() -> new RuntimeException("Subject not found"));

        String dueDateStr = (String) body.get("dueDate");
        LocalDateTime dueDate = null;
        if (dueDateStr != null && !dueDateStr.isEmpty()) {
            try { dueDate = LocalDateTime.parse(dueDateStr); } catch (Exception e) {
                dueDate = LocalDateTime.now().plusDays(7); // fallback
            }
        }

        int totalMarks = 100;
        if (body.get("totalMarks") != null) totalMarks = ((Number) body.get("totalMarks")).intValue();
        else if (body.get("maxMarks") != null) totalMarks = ((Number) body.get("maxMarks")).intValue();

        Assignment a = Assignment.builder()
                .title((String) body.get("title"))
                .description((String) body.get("description"))
                .subject(subj)
                .createdBy(userRepo.findById(auth.getCurrentUserId()).orElseThrow())
                .dueDate(dueDate)
                .maxMarks(totalMarks)
                .build();

        return ResponseEntity.ok(ApiResponse.success(toMap(aRepo.save(a))));
    }

    /**
     * Student: submit an answer to an assignment.
     */
    @PostMapping("/{id}/submit")
    public ResponseEntity<ApiResponse<?>> submit(@PathVariable Long id,
                                                  @RequestBody Map<String,String> body) {
        Long uid = auth.getCurrentUserId();
        if (subRepo.existsByAssignmentIdAndStudentId(id, uid)) {
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error("You have already submitted this assignment"));
        }
        Assignment a = aRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Assignment not found"));

        String content = body.getOrDefault("content",
                         body.getOrDefault("submissionText", ""));

        AssignmentSubmission sub = AssignmentSubmission.builder()
                .assignment(a)
                .student(userRepo.findById(uid).orElseThrow())
                .submissionText(content)
                .build();
        subRepo.save(sub);
        return ResponseEntity.ok(ApiResponse.success("Assignment submitted successfully", null));
    }

    /**
     * Faculty: get all submissions for an assignment.
     */
    @GetMapping("/{id}/submissions")
    public ResponseEntity<ApiResponse<List<Map<String,Object>>>> submissions(@PathVariable Long id) {
        List<Map<String,Object>> result = subRepo.findByAssignmentId(id).stream()
            .map(s -> {
                Map<String,Object> m = new HashMap<>();
                m.put("id", s.getId());
                // student info
                Map<String,Object> student = new HashMap<>();
                student.put("id", s.getStudent().getId());
                student.put("name", s.getStudent().getName());
                student.put("email", s.getStudent().getEmail());
                m.put("student", student);
                m.put("content", s.getSubmissionText());
                m.put("submittedAt", s.getSubmittedAt());
                m.put("status", s.getStatus());
                m.put("marksAwarded", s.getMarksGiven());
                return m;
            })
            .collect(Collectors.toList());
        return ResponseEntity.ok(ApiResponse.success(result));
    }

    /**
     * Faculty: grade a submission.
     */
    @PostMapping("/submissions/{subId}/grade")
    public ResponseEntity<ApiResponse<?>> grade(@PathVariable Long subId,
                                                 @RequestBody Map<String,Object> body) {
        AssignmentSubmission s = subRepo.findById(subId)
                .orElseThrow(() -> new RuntimeException("Submission not found"));
        int grade = ((Number) body.get("grade")).intValue();
        s.setMarksGiven(grade);
        s.setStatus(AssignmentSubmission.Status.GRADED);
        subRepo.save(s);
        return ResponseEntity.ok(ApiResponse.success("Graded successfully", null));
    }

    // ── Helper ────────────────────────────────────────────────────────────────

    private Map<String,Object> toMap(Assignment a) {
        Map<String,Object> m = new HashMap<>();
        m.put("id", a.getId());
        m.put("title", a.getTitle());
        m.put("description", a.getDescription());
        m.put("dueDate", a.getDueDate());
        m.put("totalMarks", a.getMaxMarks());
        if (a.getSubject() != null) {
            m.put("subjectName", a.getSubject().getName());
            m.put("subjectCode", a.getSubject().getCode());
        }
        if (a.getCreatedBy() != null) {
            m.put("createdByName", a.getCreatedBy().getName());
        }
        m.put("createdAt", a.getCreatedAt());
        return m;
    }
}
