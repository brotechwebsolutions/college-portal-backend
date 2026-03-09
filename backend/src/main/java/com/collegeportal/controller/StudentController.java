package com.collegeportal.controller;

import com.collegeportal.dto.request.AttendanceMarkRequest;
import com.collegeportal.dto.response.*;
import com.collegeportal.entity.*;
import com.collegeportal.repository.StudentDetailsRepository;
import com.collegeportal.service.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.Collections;
import java.util.List;

@RestController
@RequestMapping("/api/student")
@PreAuthorize("hasRole('STUDENT')")
@RequiredArgsConstructor
public class StudentController {

    private final AttendanceService attendanceService;
    private final MarksService marksService;
    private final AnnouncementService announcementService;
    private final AuthService authService;
    private final ProgramService programService;
    private final StudentDetailsRepository studentDetailsRepo;

    @PostMapping("/attendance/mark")
    public ResponseEntity<ApiResponse<String>> markAttendance(@Valid @RequestBody AttendanceMarkRequest req) {
        Long studentId = authService.getCurrentUserId();
        String result = attendanceService.markAttendance(studentId, req);
        return ResponseEntity.ok(ApiResponse.success(result));
    }

    @GetMapping("/attendance/stats")
    public ResponseEntity<ApiResponse<List<AttendanceStatsResponse>>> getAttendanceStats() {
        return ResponseEntity.ok(ApiResponse.success(attendanceService.getStudentStats(authService.getCurrentUserId())));
    }

    @GetMapping("/marks")
    public ResponseEntity<ApiResponse<List<Marks>>> getMarks() {
        return ResponseEntity.ok(ApiResponse.success(marksService.getStudentMarks(authService.getCurrentUserId())));
    }

    @GetMapping("/announcements")
    public ResponseEntity<ApiResponse<List<Announcement>>> getAnnouncements() {
        return ResponseEntity.ok(ApiResponse.success(announcementService.getGlobal()));
    }

    /**
     * Returns all subjects for the student based on their enrolled Program + current Semester.
     * Includes CORE, LAB, and any ELECTIVEs the student has chosen.
     */
    @GetMapping("/my-subjects")
    public ResponseEntity<ApiResponse<List<ProgramSubject>>> getMySubjects() {
        Long studentId = authService.getCurrentUserId();
        return studentDetailsRepo.findByUserId(studentId)
                .filter(sd -> sd.getProgram() != null)
                .map(sd -> {
                    List<ProgramSubject> subjects = programService.getStudentSubjects(
                            sd.getProgram().getId(), sd.getSemester());
                    return ResponseEntity.ok(ApiResponse.success(subjects));
                })
                .orElseGet(() -> ResponseEntity.ok(ApiResponse.success(Collections.emptyList())));
    }

    /** Returns the student's chosen elective subjects */
    @GetMapping("/electives")
    public ResponseEntity<ApiResponse<List<StudentElective>>> getMyElectives() {
        Long studentId = authService.getCurrentUserId();
        return ResponseEntity.ok(ApiResponse.success(programService.getStudentElectives(studentId)));
    }

    /** Enroll in an elective */
    @PostMapping("/electives/{programSubjectId}/enroll")
    public ResponseEntity<ApiResponse<StudentElective>> enrollElective(@PathVariable Long programSubjectId) {
        Long studentId = authService.getCurrentUserId();
        return ResponseEntity.ok(ApiResponse.success("Enrolled in elective",
                programService.enrollElective(studentId, programSubjectId)));
    }

    /** Drop an elective */
    @DeleteMapping("/electives/{programSubjectId}/drop")
    public ResponseEntity<ApiResponse<?>> dropElective(@PathVariable Long programSubjectId) {
        Long studentId = authService.getCurrentUserId();
        programService.dropElective(studentId, programSubjectId);
        return ResponseEntity.ok(ApiResponse.success("Dropped elective", null));
    }

    /** Returns student's program + current semester info */
    @GetMapping("/my-program")
    public ResponseEntity<ApiResponse<java.util.Map<String, Object>>> getMyProgram() {
        Long studentId = authService.getCurrentUserId();
        return studentDetailsRepo.findByUserId(studentId)
                .map(sd -> {
                    java.util.Map<String, Object> info = new java.util.LinkedHashMap<>();
                    info.put("semester", sd.getSemester());
                    info.put("section", sd.getSection());
                    info.put("rollNumber", sd.getRollNumber());
                    info.put("batch", sd.getBatch());
                    info.put("program", sd.getProgram());
                    info.put("department", sd.getDepartment());
                    if (sd.getProgram() != null) {
                        info.put("subjects", programService.getStudentSubjects(
                                sd.getProgram().getId(), sd.getSemester()));
                        info.put("electives", programService.getStudentElectives(studentId));
                    }
                    return ResponseEntity.ok(ApiResponse.success(info));
                })
                .orElseGet(() -> ResponseEntity.ok(ApiResponse.success(java.util.Collections.emptyMap())));
    }

    /**
     * Attendance report endpoint: date-range filtered records for PDF/Excel export.
     * range: weekly | monthly | custom
     */
    @GetMapping("/attendance/report")
    public ResponseEntity<ApiResponse<java.util.Map<String, Object>>> getAttendanceReport(
            @RequestParam(defaultValue = "monthly") String range,
            @RequestParam(required = false) Long subjectId,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to) {
        Long studentId = authService.getCurrentUserId();
        java.time.LocalDate toDate = java.time.LocalDate.now();
        java.time.LocalDate fromDate;
        switch (range) {
            case "weekly":  fromDate = toDate.minusDays(6); break;
            case "custom":
                fromDate = (from != null) ? java.time.LocalDate.parse(from) : toDate.minusDays(30);
                if (to != null) toDate = java.time.LocalDate.parse(to);
                break;
            default: fromDate = toDate.withDayOfMonth(1); break;
        }
        java.util.List<com.collegeportal.entity.Attendance> records = (subjectId != null)
            ? attendanceService.getStudentAttendanceInRange(studentId, subjectId, fromDate, toDate)
            : attendanceService.getStudentAllAttendanceInRange(studentId, fromDate, toDate);

        java.util.Map<String, Object> result = new java.util.LinkedHashMap<>();
        result.put("range", range);
        result.put("from", fromDate.toString());
        result.put("to", toDate.toString());
        result.put("records", records);
        result.put("stats", attendanceService.getStudentStats(studentId));
        return ResponseEntity.ok(ApiResponse.success(result));
    }
    /**
     * Daily slot-wise attendance for a specific date.
     * Returns each class session held on that day with PRESENT/ABSENT status.
     */
    @GetMapping("/attendance/daily")
    public ResponseEntity<ApiResponse<java.util.Map<String, Object>>> getDailyAttendance(
            @RequestParam String date) {
        Long studentId = authService.getCurrentUserId();
        java.time.LocalDate localDate = java.time.LocalDate.parse(date);
        return ResponseEntity.ok(ApiResponse.success(
                attendanceService.getStudentDailyAttendance(studentId, localDate)));
    }

    /**
     * Monthly calendar data — returns one entry per date that has any attendance.
     * Used to colour-code the calendar in the frontend.
     * ?year=2026&month=3  (month is 1-based)
     */
    @GetMapping("/attendance/calendar")
    public ResponseEntity<ApiResponse<java.util.List<java.util.Map<String, Object>>>> getCalendar(
            @RequestParam int year,
            @RequestParam int month) {
        Long studentId = authService.getCurrentUserId();
        java.time.LocalDate from = java.time.LocalDate.of(year, month, 1);
        java.time.LocalDate to   = from.withDayOfMonth(from.lengthOfMonth());
        return ResponseEntity.ok(ApiResponse.success(
                attendanceService.getStudentMonthlyCalendar(studentId, from, to)));
    }

    /**
     * Full progress report: marks + attendance per subject, GPA estimate,
     * attendance trend. Used by the Progress Report page.
     */
    @GetMapping("/progress")
    public ResponseEntity<ApiResponse<java.util.Map<String, Object>>> getProgressReport() {
        Long studentId = authService.getCurrentUserId();

        // Marks
        java.util.List<com.collegeportal.entity.Marks> marks = marksService.getStudentMarks(studentId);

        // Attendance stats
        java.util.List<com.collegeportal.dto.response.AttendanceStatsResponse> attStats =
                attendanceService.getStudentStats(studentId);

        // Group marks by subject
        java.util.Map<Long, java.util.List<com.collegeportal.entity.Marks>> bySubject = new java.util.LinkedHashMap<>();
        for (com.collegeportal.entity.Marks m : marks) {
            bySubject.computeIfAbsent(m.getSubject().getId(), k -> new java.util.ArrayList<>()).add(m);
        }

        // Build per-subject summary
        java.util.List<java.util.Map<String, Object>> subjects = new java.util.ArrayList<>();
        for (java.util.Map.Entry<Long, java.util.List<com.collegeportal.entity.Marks>> e : bySubject.entrySet()) {
            com.collegeportal.entity.Subject subj = e.getValue().get(0).getSubject();
            double totalObtained = e.getValue().stream().mapToDouble(com.collegeportal.entity.Marks::getMarksObtained).sum();
            double totalMax      = e.getValue().stream().mapToDouble(com.collegeportal.entity.Marks::getTotalMarks).sum();
            double pct = totalMax > 0 ? (totalObtained / totalMax) * 100 : 0;

            // Attendance for this subject
            com.collegeportal.dto.response.AttendanceStatsResponse att = attStats.stream()
                    .filter(a -> a.getSubjectId().equals(subj.getId())).findFirst().orElse(null);

            java.util.Map<String, Object> sm = new java.util.LinkedHashMap<>();
            sm.put("subjectId", subj.getId());
            sm.put("subjectName", subj.getName());
            sm.put("subjectCode", subj.getCode());
            sm.put("credits", subj.getCredits());
            sm.put("marksPct", Math.round(pct * 10.0) / 10.0);
            sm.put("totalObtained", totalObtained);
            sm.put("totalMax", totalMax);
            sm.put("attendancePct", att != null ? Math.round(att.getPercentage() * 10.0) / 10.0 : null);
            sm.put("totalClasses", att != null ? att.getTotalClasses() : 0);
            sm.put("presentCount", att != null ? att.getPresentCount() : 0);
            sm.put("exams", e.getValue().stream().map(m -> {
                java.util.Map<String, Object> em = new java.util.LinkedHashMap<>();
                em.put("examType", m.getExamType());
                em.put("obtained", m.getMarksObtained());
                em.put("total", m.getTotalMarks());
                em.put("pct", m.getTotalMarks() > 0 ? Math.round(m.getMarksObtained() / m.getTotalMarks() * 1000.0) / 10.0 : 0);
                return em;
            }).toList());
            subjects.add(sm);
        }

        // GPA estimate (10-point scale)
        double gpa = subjects.isEmpty() ? 0 : subjects.stream()
                .mapToDouble(s -> (double)(Integer)s.get("credits") *
                        gradePoint((double)(Double)s.get("marksPct")))
                .sum() / subjects.stream().mapToDouble(s -> (Integer)s.get("credits")).sum();

        int totalCredits  = subjects.stream().mapToInt(s -> (Integer)s.get("credits")).sum();
        double avgAtt     = attStats.isEmpty() ? 0 : attStats.stream()
                .mapToDouble(com.collegeportal.dto.response.AttendanceStatsResponse::getPercentage).average().orElse(0);

        java.util.Map<String, Object> result = new java.util.LinkedHashMap<>();
        result.put("subjects", subjects);
        result.put("gpa", Math.round(gpa * 100.0) / 100.0);
        result.put("totalCredits", totalCredits);
        result.put("avgAttendance", Math.round(avgAtt * 10.0) / 10.0);
        result.put("subjectCount", subjects.size());
        return ResponseEntity.ok(ApiResponse.success(result));
    }

    private double gradePoint(double pct) {
        if (pct >= 90) return 10; if (pct >= 80) return 9; if (pct >= 70) return 8;
        if (pct >= 60) return 7;  if (pct >= 50) return 6; if (pct >= 45) return 5;
        if (pct >= 40) return 4;  return 0;
    }


}