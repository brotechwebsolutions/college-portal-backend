package com.collegeportal.controller;

import com.collegeportal.dto.request.*;
import com.collegeportal.dto.response.*;
import com.collegeportal.entity.*;
import com.collegeportal.service.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/faculty")
@PreAuthorize("hasAnyRole('ADMIN','HOD','FACULTY')")
@RequiredArgsConstructor
public class FacultyController {

    private final AttendanceService attendanceService;
    private final SubjectService subjectService;
    private final MarksService marksService;
    private final AuthService authService;
    private final UserService userService;

    @PostMapping("/attendance/start")
    public ResponseEntity<ApiResponse<AttendanceSessionResponse>> startAttendance(
            @RequestParam Long subjectId,
            @RequestParam(defaultValue = "A") String section,
            @RequestParam(required = false) String slotStartTime,
            @RequestParam(required = false) String slotEndTime) {
        Long facultyId = authService.getCurrentUserId();
        return ResponseEntity.ok(ApiResponse.success(
                attendanceService.startSession(facultyId, subjectId, section, slotStartTime, slotEndTime)));
    }

    @PostMapping("/attendance/{sessionId}/close")
    public ResponseEntity<ApiResponse<?>> closeSession(@PathVariable Long sessionId) {
        attendanceService.closeSession(sessionId, authService.getCurrentUserId());
        return ResponseEntity.ok(ApiResponse.success("Session closed", null));
    }

    @GetMapping("/attendance/session/{sessionId}")
    public ResponseEntity<ApiResponse<List<Attendance>>> getSessionAttendance(@PathVariable Long sessionId) {
        return ResponseEntity.ok(ApiResponse.success(attendanceService.getSessionAttendance(sessionId)));
    }

    @GetMapping("/attendance/sessions")
    public ResponseEntity<ApiResponse<List<AttendanceSession>>> getMySessions() {
        Long facultyId = authService.getCurrentUserId();
        return ResponseEntity.ok(ApiResponse.success(attendanceService.getFacultySessions(facultyId)));
    }

    @GetMapping("/attendance/history/{subjectId}")
    public ResponseEntity<ApiResponse<List<AttendanceSession>>> getSubjectSessions(@PathVariable Long subjectId) {
        return ResponseEntity.ok(ApiResponse.success(attendanceService.getSubjectSessions(subjectId)));
    }

    @GetMapping("/subjects")
    public ResponseEntity<ApiResponse<List<FacultySubject>>> getMySubjects() {
        return ResponseEntity.ok(ApiResponse.success(subjectService.getFacultySubjects(authService.getCurrentUserId())));
    }

    @PostMapping("/marks")
    public ResponseEntity<ApiResponse<Marks>> enterMarks(@Valid @RequestBody MarksRequest req) {
        return ResponseEntity.ok(ApiResponse.success(marksService.saveMarks(authService.getCurrentUserId(), req)));
    }

    @GetMapping("/marks/subject/{subjectId}")
    public ResponseEntity<ApiResponse<List<Marks>>> getSubjectMarks(@PathVariable Long subjectId) {
        return ResponseEntity.ok(ApiResponse.success(marksService.getSubjectMarks(subjectId)));
    }

    // Get all students for a given subject (by department + semester)
    @GetMapping("/subjects/{subjectId}/students")
    public ResponseEntity<ApiResponse<List<UserResponse>>> getStudentsForSubject(@PathVariable Long subjectId) {
        return ResponseEntity.ok(ApiResponse.success(marksService.getStudentsForSubject(subjectId)));
    }

    /**
     * Manual attendance — faculty submits a full roster (present/absent per student).
     * Used when faculty clicks a timetable slot and marks manually instead of QR.
     */
    @PostMapping("/attendance/manual")
    public ResponseEntity<ApiResponse<AttendanceSessionResponse>> manualAttendance(
            @RequestParam Long subjectId,
            @RequestParam(defaultValue = "A") String section,
            @RequestBody List<AttendanceService.ManualAttendanceEntry> entries) {
        Long facultyId = authService.getCurrentUserId();
        return ResponseEntity.ok(ApiResponse.success(
                attendanceService.markManualAttendance(facultyId, subjectId, section, entries)));
    }
}
