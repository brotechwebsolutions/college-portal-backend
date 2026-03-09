package com.collegeportal.controller;

import com.collegeportal.dto.response.ApiResponse;
import com.collegeportal.entity.Department;
import com.collegeportal.entity.ExamSchedule;
import com.collegeportal.entity.Subject;
import com.collegeportal.repository.*;
import com.collegeportal.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/exams")
@RequiredArgsConstructor
public class ExamController {

    private final ExamScheduleRepository examRepo;
    private final DepartmentRepository deptRepo;
    private final SubjectRepository subjectRepo;
    private final StudentDetailsRepository studentDetailsRepo;
    private final AuthService authService;

    /** All published exams — any authenticated user */
    @GetMapping
    public ResponseEntity<ApiResponse<List<ExamSchedule>>> getAll() {
        return ResponseEntity.ok(ApiResponse.success(examRepo.findByIsPublishedTrueOrderByExamDateAsc()));
    }

    /** Student: get exams relevant to their dept + semester */
    @GetMapping("/my")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<ApiResponse<List<ExamSchedule>>> getMyExams() {
        Long studentId = authService.getCurrentUserId();
        return studentDetailsRepo.findByUserId(studentId)
                .filter(sd -> sd.getDepartment() != null)
                .map(sd -> ResponseEntity.ok(ApiResponse.success(
                        examRepo.findPublishedByDeptAndSemester(sd.getDepartment().getId(), sd.getSemester()))))
                .orElseGet(() -> ResponseEntity.ok(ApiResponse.success(List.of())));
    }

    /** Admin / HOD: create exam entry */
    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<ExamSchedule>> create(@RequestBody Map<String, Object> body) {
        ExamSchedule exam = new ExamSchedule();
        exam.setTitle(String.valueOf(body.get("title")));
        exam.setExamType(String.valueOf(body.getOrDefault("examType", "MIDTERM")));
        exam.setExamDate(LocalDate.parse(String.valueOf(body.get("examDate"))));
        exam.setStartTime(String.valueOf(body.getOrDefault("startTime", "09:00")));
        exam.setEndTime(String.valueOf(body.getOrDefault("endTime", "12:00")));
        exam.setHallNumber(String.valueOf(body.getOrDefault("hallNumber", "")));
        exam.setSemester(body.get("semester") != null ? ((Number) body.get("semester")).intValue() : null);
        exam.setSection(String.valueOf(body.getOrDefault("section", "")));
        exam.setMaxMarks(body.get("maxMarks") != null ? ((Number) body.get("maxMarks")).intValue() : 100);
        exam.setPublished(Boolean.TRUE.equals(body.get("isPublished")));

        if (body.get("departmentId") != null) {
            deptRepo.findById(((Number) body.get("departmentId")).longValue())
                    .ifPresent(exam::setDepartment);
        }
        if (body.get("subjectId") != null) {
            subjectRepo.findById(((Number) body.get("subjectId")).longValue())
                    .ifPresent(exam::setSubject);
        }
        return ResponseEntity.ok(ApiResponse.success(examRepo.save(exam)));
    }

    /** Publish / unpublish */
    @PostMapping("/{id}/publish")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<ExamSchedule>> togglePublish(@PathVariable Long id) {
        ExamSchedule exam = examRepo.findById(id).orElseThrow();
        exam.setPublished(!exam.isPublished());
        return ResponseEntity.ok(ApiResponse.success(examRepo.save(exam)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<?>> delete(@PathVariable Long id) {
        examRepo.deleteById(id);
        return ResponseEntity.ok(ApiResponse.success("Deleted", null));
    }
}
