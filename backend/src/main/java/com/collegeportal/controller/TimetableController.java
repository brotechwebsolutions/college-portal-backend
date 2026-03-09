package com.collegeportal.controller;

import com.collegeportal.dto.response.ApiResponse;
import com.collegeportal.entity.Department;
import com.collegeportal.entity.Subject;
import com.collegeportal.entity.Timetable;
import com.collegeportal.entity.User;
import com.collegeportal.repository.DepartmentRepository;
import com.collegeportal.repository.FacultyDetailsRepository;
import com.collegeportal.repository.SubjectRepository;
import com.collegeportal.repository.TimetableRepository;
import com.collegeportal.repository.UserRepository;
import com.collegeportal.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/timetable")
@RequiredArgsConstructor
public class TimetableController {

    private final TimetableRepository timetableRepository;
    private final DepartmentRepository departmentRepository;
    private final FacultyDetailsRepository facultyDetailsRepository;
    private final SubjectRepository subjectRepository;
    private final UserRepository userRepository;
    private final AuthService authService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<Timetable>>> getAll() {
        return ResponseEntity.ok(ApiResponse.success(timetableRepository.findAll()));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<Timetable>> create(@RequestBody Timetable timetable) {
        // Auto-populate subjectName from subjectId
        if (timetable.getSubjectId() != null) {
            subjectRepository.findById(timetable.getSubjectId()).ifPresent(s -> {
                timetable.setSubjectName(s.getName());
            });
        }
        // Auto-populate facultyName from facultyId
        if (timetable.getFacultyId() != null) {
            userRepository.findById(timetable.getFacultyId()).ifPresent(u -> {
                timetable.setFacultyName(u.getName());
            });
        }
        // Auto-resolve departmentId if not supplied by client
        if (timetable.getDepartmentId() == null) {
            Long userId = authService.getCurrentUserId();
            String role = authService.getCurrentUser().getAuthorities()
                    .stream().findFirst().map(a -> a.getAuthority()).orElse("");

            if (role.contains("HOD")) {
                // HOD: find the department where this user is the HOD
                departmentRepository.findAll().stream()
                        .filter(d -> d.getHod() != null && d.getHod().getId().equals(userId))
                        .findFirst()
                        .ifPresent(d -> timetable.setDepartmentId(d.getId()));
            } else if (role.contains("FACULTY")) {
                // FACULTY: get department from FacultyDetails
                facultyDetailsRepository.findByUserId(userId)
                        .filter(fd -> fd.getDepartment() != null)
                        .ifPresent(fd -> timetable.setDepartmentId(fd.getDepartment().getId()));
            }
            // ADMIN with no departmentId — use first available department as fallback
            if (timetable.getDepartmentId() == null) {
                departmentRepository.findAll().stream()
                        .findFirst()
                        .ifPresent(d -> timetable.setDepartmentId(d.getId()));
            }
        }
        return ResponseEntity.ok(ApiResponse.success(timetableRepository.save(timetable)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<?>> delete(@PathVariable Long id) {
        timetableRepository.deleteById(id);
        return ResponseEntity.ok(ApiResponse.success("Deleted", null));
    }

    @GetMapping("/dept/{departmentId}")
    public ResponseEntity<ApiResponse<List<Timetable>>> getByDept(@PathVariable Long departmentId) {
        return ResponseEntity.ok(ApiResponse.success(timetableRepository.findByDepartmentId(departmentId)));
    }

    /** All subjects — for timetable form dropdown */
    @GetMapping("/subjects")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<List<Subject>>> getSubjects() {
        return ResponseEntity.ok(ApiResponse.success(subjectRepository.findAll()));
    }

    /** All active faculty — for timetable form dropdown */
    @GetMapping("/faculty")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getFaculty() {
        List<Map<String, Object>> faculty = userRepository.findByRoleAndIsActiveTrue(User.Role.FACULTY)
                .stream()
                .map(u -> Map.<String, Object>of(
                        "id", u.getId(),
                        "name", u.getName(),
                        "email", u.getEmail()
                ))
                .toList();
        return ResponseEntity.ok(ApiResponse.success(faculty));
    }

    /** Returns all departments so the Add Timetable form can show a department picker for ADMINs */
    @GetMapping("/departments")
    public ResponseEntity<ApiResponse<List<Department>>> getDepartments() {
        return ResponseEntity.ok(ApiResponse.success(departmentRepository.findAll()));
    }
}
