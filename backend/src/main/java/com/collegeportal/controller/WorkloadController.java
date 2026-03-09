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
@RequestMapping("/api/workload")
@RequiredArgsConstructor
public class WorkloadController {

    private final FacultySubjectRepository facultySubjectRepo;
    private final FacultyDetailsRepository facultyDetailsRepo;
    private final AttendanceSessionRepository sessionRepo;
    private final TimetableRepository timetableRepo;
    private final UserRepository userRepo;
    private final DepartmentRepository deptRepo;
    private final AuthService authService;

    /** HOD / Admin: full workload summary for a department */
    @GetMapping("/department")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getDeptWorkload(
            @RequestParam(required = false) Long departmentId) {

        Long deptId = departmentId;
        if (deptId == null) {
            // HOD: auto-detect their department
            Long userId = authService.getCurrentUserId();
            deptId = deptRepo.findAll().stream()
                    .filter(d -> d.getHod() != null && d.getHod().getId().equals(userId))
                    .map(Department::getId).findFirst()
                    .orElse(null);
        }

        List<User> facultyList = userRepo.findByRole(User.Role.FACULTY);
        // Filter to department if we know it
        final Long finalDeptId = deptId;
        if (finalDeptId != null) {
            facultyList = facultyList.stream().filter(f -> {
                return facultyDetailsRepo.findByUserId(f.getId())
                        .map(fd -> fd.getDepartment() != null && fd.getDepartment().getId().equals(finalDeptId))
                        .orElse(false);
            }).toList();
        }

        List<Map<String, Object>> workloads = new ArrayList<>();
        for (User faculty : facultyList) {
            List<FacultySubject> assignments = facultySubjectRepo.findByFacultyId(faculty.getId());

            // Sessions conducted this month
            long sessionsThisMonth = sessionRepo.findByFacultyIdOrderByStartTimeDesc(faculty.getId())
                    .stream().filter(s -> s.getStartTime() != null &&
                            s.getStartTime().getMonth() == java.time.LocalDateTime.now().getMonth() &&
                            s.getStartTime().getYear() == java.time.LocalDateTime.now().getYear())
                    .count();

            // Timetable hours per week
            var timetableEntries = timetableRepo.findAll().stream()
                    .filter(t -> t.getFacultyName() != null &&
                            t.getFacultyName().equalsIgnoreCase(faculty.getName()))
                    .toList();
            int weeklySlots = timetableEntries.size();

            Map<String, Object> wl = new LinkedHashMap<>();
            wl.put("facultyId", faculty.getId());
            wl.put("name", faculty.getName());
            wl.put("email", faculty.getEmail());
            wl.put("subjectCount", assignments.size());
            wl.put("subjects", assignments.stream().map(a -> {
                Map<String, Object> sm = new LinkedHashMap<>();
                sm.put("id", a.getSubject().getId());
                sm.put("name", a.getSubject().getName());
                sm.put("code", a.getSubject().getCode());
                sm.put("credits", a.getSubject().getCredits());
                sm.put("semester", a.getSubject().getSemester());
                sm.put("section", a.getSection());
                return sm;
            }).toList());
            wl.put("sessionsThisMonth", sessionsThisMonth);
            wl.put("weeklySlots", weeklySlots);
            wl.put("totalCredits", assignments.stream()
                    .mapToInt(a -> a.getSubject().getCredits()).sum());

            facultyDetailsRepo.findByUserId(faculty.getId()).ifPresent(fd -> {
                wl.put("designation", fd.getDesignation());
                wl.put("employeeId", fd.getEmployeeId());
            });
            workloads.add(wl);
        }

        // Department summary
        int totalSubjectSlots = workloads.stream().mapToInt(w -> (Integer) w.get("subjectCount")).sum();
        OptionalDouble avgLoad = workloads.stream()
                .mapToInt(w -> (Integer) w.get("subjectCount")).average();

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("faculty", workloads);
        result.put("totalFaculty", workloads.size());
        result.put("totalSubjectSlots", totalSubjectSlots);
        result.put("avgSubjectsPerFaculty", avgLoad.isPresent() ? Math.round(avgLoad.getAsDouble() * 10.0) / 10.0 : 0);
        result.put("departmentId", finalDeptId);

        return ResponseEntity.ok(ApiResponse.success(result));
    }

    /** Faculty: own workload summary */
    @GetMapping("/my")
    @PreAuthorize("hasAnyRole('FACULTY','HOD')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getMyWorkload() {
        Long userId = authService.getCurrentUserId();
        List<FacultySubject> assignments = facultySubjectRepo.findByFacultyId(userId);

        long totalSessions = sessionRepo.findByFacultyIdOrderByStartTimeDesc(userId).size();
        long thisMonthSessions = sessionRepo.findByFacultyIdOrderByStartTimeDesc(userId)
                .stream().filter(s -> s.getStartTime() != null &&
                        s.getStartTime().getMonth() == java.time.LocalDateTime.now().getMonth())
                .count();

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("subjectCount", assignments.size());
        result.put("totalCredits", assignments.stream().mapToInt(a -> a.getSubject().getCredits()).sum());
        result.put("totalSessions", totalSessions);
        result.put("sessionsThisMonth", thisMonthSessions);
        result.put("subjects", assignments.stream().map(a -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", a.getSubject().getId());
            m.put("name", a.getSubject().getName());
            m.put("code", a.getSubject().getCode());
            m.put("credits", a.getSubject().getCredits());
            m.put("semester", a.getSubject().getSemester());
            m.put("section", a.getSection());
            long subSessions = sessionRepo.findBySubjectIdOrderByStartTimeDesc(a.getSubject().getId())
                    .stream().filter(s -> s.getFaculty().getId().equals(userId)).count();
            m.put("sessionsConducted", subSessions);
            return m;
        }).toList());
        return ResponseEntity.ok(ApiResponse.success(result));
    }
}
