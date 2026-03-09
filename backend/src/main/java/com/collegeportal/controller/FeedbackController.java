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

@RestController @RequestMapping("/api/feedback") @RequiredArgsConstructor
public class FeedbackController {

    private final FacultyFeedbackRepository feedbackRepo;
    private final FacultySubjectRepository facultySubjectRepo;
    private final UserRepository userRepo;
    private final SubjectRepository subjectRepo;
    private final AuthService authService;

    private String currentYear() {
        int y = java.time.Year.now().getValue();
        return y + "-" + (y + 1 - 2000);
    }

    /** Student: submit feedback */
    @PostMapping
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<ApiResponse<FacultyFeedback>> submit(@RequestBody Map<String, Object> body) {
        Long studentId = authService.getCurrentUserId();
        Long facultyId = ((Number) body.get("facultyId")).longValue();
        Long subjectId = ((Number) body.get("subjectId")).longValue();
        String year    = currentYear();

        if (feedbackRepo.existsByStudentIdAndFacultyIdAndSubjectIdAndAcademicYear(studentId, facultyId, subjectId, year))
            return ResponseEntity.badRequest().body(ApiResponse.<FacultyFeedback>builder()
                .success(false).message("You have already submitted feedback for this faculty this year.").build());

        FacultyFeedback fb = FacultyFeedback.builder()
            .student(userRepo.findById(studentId).orElseThrow())
            .faculty(userRepo.findById(facultyId).orElseThrow())
            .subject(subjectRepo.findById(subjectId).orElseThrow())
            .ratingTeaching(num(body, "ratingTeaching"))
            .ratingKnowledge(num(body, "ratingKnowledge"))
            .ratingCommunication(num(body, "ratingCommunication"))
            .ratingAvailability(num(body, "ratingAvailability"))
            .ratingOverall(num(body, "ratingOverall"))
            .comments(body.get("comments") != null ? body.get("comments").toString() : null)
            .academicYear(year)
            .isAnonymous(true)
            .build();
        return ResponseEntity.ok(ApiResponse.success(feedbackRepo.save(fb)));
    }

    /** Student: which faculty+subject combos I've already reviewed */
    @GetMapping("/my")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<ApiResponse<List<FacultyFeedback>>> myFeedback() {
        return ResponseEntity.ok(ApiResponse.success(
            feedbackRepo.findByStudentIdAndAcademicYear(authService.getCurrentUserId(), currentYear())));
    }

    /** HOD / Admin: analytics for a faculty member */
    @GetMapping("/faculty/{facultyId}")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> facultyReport(@PathVariable Long facultyId) {
        String year = currentYear();
        List<FacultyFeedback> list = feedbackRepo.findByFacultyIdAndAcademicYear(facultyId, year);
        User faculty = userRepo.findById(facultyId).orElseThrow();

        if (list.isEmpty()) {
            Map<String, Object> empty = new LinkedHashMap<>();
            empty.put("faculty", faculty.getName()); empty.put("responseCount", 0);
            return ResponseEntity.ok(ApiResponse.success(empty));
        }

        double teaching      = list.stream().mapToInt(FacultyFeedback::getRatingTeaching).average().orElse(0);
        double knowledge     = list.stream().mapToInt(FacultyFeedback::getRatingKnowledge).average().orElse(0);
        double communication = list.stream().mapToInt(FacultyFeedback::getRatingCommunication).average().orElse(0);
        double availability  = list.stream().mapToInt(FacultyFeedback::getRatingAvailability).average().orElse(0);
        double overall       = list.stream().mapToInt(FacultyFeedback::getRatingOverall).average().orElse(0);

        // Non-anonymous comments (if any marked not anonymous)
        List<String> comments = list.stream()
            .filter(f -> !f.isAnonymous() && f.getComments() != null && !f.getComments().isBlank())
            .map(FacultyFeedback::getComments).toList();

        Map<String, Object> m = new LinkedHashMap<>();
        m.put("facultyId", facultyId); m.put("facultyName", faculty.getName());
        m.put("academicYear", year); m.put("responseCount", list.size());
        m.put("avgTeaching",      round(teaching));
        m.put("avgKnowledge",     round(knowledge));
        m.put("avgCommunication", round(communication));
        m.put("avgAvailability",  round(availability));
        m.put("avgOverall",       round(overall));
        m.put("comments", comments);
        // Distribution 1–5 for overall
        Map<String, Long> dist = new LinkedHashMap<>();
        for (int i = 1; i <= 5; i++) {
            final int rating = i;
            dist.put(String.valueOf(i), list.stream().filter(f -> f.getRatingOverall() == rating).count());
        }
        m.put("overallDistribution", dist);
        return ResponseEntity.ok(ApiResponse.success(m));
    }

    /** HOD: list of all faculty with their avg overall rating */
    @GetMapping("/summary")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> summary() {
        String year = currentYear();
        List<User> faculty = userRepo.findByRole(User.Role.FACULTY);
        List<Map<String, Object>> result = faculty.stream().map(f -> {
            List<FacultyFeedback> fb = feedbackRepo.findByFacultyIdAndAcademicYear(f.getId(), year);
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("facultyId", f.getId()); m.put("name", f.getName()); m.put("email", f.getEmail());
            m.put("responseCount", fb.size());
            m.put("avgOverall", fb.isEmpty() ? null : round(fb.stream().mapToInt(FacultyFeedback::getRatingOverall).average().orElse(0)));
            return m;
        }).toList();
        return ResponseEntity.ok(ApiResponse.success(result));
    }

    private int num(Map<String, Object> m, String k) { return m.get(k) != null ? ((Number) m.get(k)).intValue() : 3; }
    private double round(double v) { return Math.round(v * 10.0) / 10.0; }
}
