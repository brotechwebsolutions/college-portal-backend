package com.collegeportal.controller;

import com.collegeportal.dto.request.CreateProgramRequest;
import com.collegeportal.dto.request.MapSubjectToProgramRequest;
import com.collegeportal.dto.response.ApiResponse;
import com.collegeportal.entity.*;
import com.collegeportal.service.AuthService;
import com.collegeportal.service.ProgramService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/programs")
@RequiredArgsConstructor
public class ProgramController {

    private final ProgramService programService;
    private final AuthService authService;

    // ── PROGRAM CRUD (Admin only) ─────────────────────────────

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Program>> createProgram(
            @Valid @RequestBody CreateProgramRequest req) {
        return ResponseEntity.ok(ApiResponse.success("Program created",
                programService.createProgram(req)));
    }

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<Program>>> getAllPrograms() {
        return ResponseEntity.ok(ApiResponse.success(programService.getAllPrograms()));
    }

    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Program>> getProgram(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(programService.getProgramById(id)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Program>> updateProgram(
            @PathVariable Long id, @Valid @RequestBody CreateProgramRequest req) {
        return ResponseEntity.ok(ApiResponse.success("Program updated",
                programService.updateProgram(id, req)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<?>> deleteProgram(@PathVariable Long id) {
        programService.deleteProgram(id);
        return ResponseEntity.ok(ApiResponse.success("Program deactivated", null));
    }

    // ── SUBJECT MAPPING (Admin & HOD) ─────────────────────────

    @PostMapping("/{programId}/subjects")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<ProgramSubject>> mapSubject(
            @PathVariable Long programId,
            @Valid @RequestBody MapSubjectToProgramRequest req) {
        return ResponseEntity.ok(ApiResponse.success("Subject mapped",
                programService.mapSubjectToProgram(programId, req)));
    }

    @DeleteMapping("/{programId}/subjects/{subjectId}")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<?>> unmapSubject(
            @PathVariable Long programId, @PathVariable Long subjectId) {
        programService.unmapSubject(programId, subjectId);
        return ResponseEntity.ok(ApiResponse.success("Subject removed from program", null));
    }

    @GetMapping("/{programId}/subjects")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<ProgramSubject>>> getProgramSubjects(
            @PathVariable Long programId) {
        return ResponseEntity.ok(ApiResponse.success(
                programService.getProgramSubjects(programId)));
    }

    @GetMapping("/{programId}/subjects/semester/{semester}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<ProgramSubject>>> getProgramSubjectsBySemester(
            @PathVariable Long programId, @PathVariable int semester) {
        return ResponseEntity.ok(ApiResponse.success(
                programService.getProgramSubjectsBySemester(programId, semester)));
    }

    // ── ELECTIVE ENROLLMENT (Student) ─────────────────────────

    @PostMapping("/electives/{programSubjectId}/enroll")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<ApiResponse<StudentElective>> enrollElective(
            @PathVariable Long programSubjectId) {
        Long studentId = authService.getCurrentUserId();
        return ResponseEntity.ok(ApiResponse.success("Enrolled in elective",
                programService.enrollElective(studentId, programSubjectId)));
    }

    @DeleteMapping("/electives/{programSubjectId}/drop")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<ApiResponse<?>> dropElective(
            @PathVariable Long programSubjectId) {
        Long studentId = authService.getCurrentUserId();
        programService.dropElective(studentId, programSubjectId);
        return ResponseEntity.ok(ApiResponse.success("Dropped elective", null));
    }

    @GetMapping("/electives/my")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<ApiResponse<List<StudentElective>>> getMyElectives() {
        Long studentId = authService.getCurrentUserId();
        return ResponseEntity.ok(ApiResponse.success(
                programService.getStudentElectives(studentId)));
    }

    // ── STUDENT SUBJECTS VIEW ─────────────────────────────────

    @GetMapping("/{programId}/semester/{semester}/subjects")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<ProgramSubject>>> getSubjectsForSemester(
            @PathVariable Long programId, @PathVariable int semester) {
        return ResponseEntity.ok(ApiResponse.success(
                programService.getStudentSubjects(programId, semester)));
    }

    // ── FULL PROGRAM STRUCTURE (Admin view with all semesters) ──

    @GetMapping("/{programId}/structure")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<java.util.Map<Integer, List<ProgramSubject>>>> getProgramStructure(
            @PathVariable Long programId) {
        return ResponseEntity.ok(ApiResponse.success(
                programService.getProgramStructure(programId)));
    }

    // ── ASSIGN FACULTY TO PROGRAM SUBJECT (Admin/HOD) ──────────

    @PostMapping("/{programId}/subjects/{programSubjectId}/faculty")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<?>> assignFacultyToProgramSubject(
            @PathVariable Long programId,
            @PathVariable Long programSubjectId,
            @RequestParam Long facultyId,
            @RequestParam(defaultValue = "A") String section) {
        programService.assignFacultyToProgramSubject(programSubjectId, facultyId, section);
        return ResponseEntity.ok(ApiResponse.success("Faculty assigned to subject", null));
    }

    @DeleteMapping("/{programId}/subjects/{programSubjectId}/faculty/{facultyId}")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<?>> removeFacultyFromProgramSubject(
            @PathVariable Long programId,
            @PathVariable Long programSubjectId,
            @PathVariable Long facultyId) {
        programService.removeFacultyFromProgramSubject(programSubjectId, facultyId);
        return ResponseEntity.ok(ApiResponse.success("Faculty removed from subject", null));
    }

    // ── GET FACULTY ASSIGNMENTS FOR A PROGRAM SUBJECT ─────────

    @GetMapping("/subjects/{programSubjectId}/faculty")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<com.collegeportal.entity.FacultySubject>>> getFacultyForProgramSubject(
            @PathVariable Long programSubjectId) {
        return ResponseEntity.ok(ApiResponse.success(
                programService.getFacultyForProgramSubject(programSubjectId)));
    }

    // ── UPDATE PROGRAM SUBJECT (change semester, type) ─────────

    @PutMapping("/{programId}/subjects/{programSubjectId}")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<ProgramSubject>> updateProgramSubject(
            @PathVariable Long programId,
            @PathVariable Long programSubjectId,
            @RequestBody com.collegeportal.dto.request.MapSubjectToProgramRequest req) {
        return ResponseEntity.ok(ApiResponse.success("Updated",
                programService.updateProgramSubject(programSubjectId, req)));
    }
}
