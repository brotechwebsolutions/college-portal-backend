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
@RequestMapping("/api/hod")
@PreAuthorize("hasAnyRole('ADMIN','HOD')")
@RequiredArgsConstructor
public class HodController {

    private final UserService userService;
    private final SubjectService subjectService;
    private final DepartmentService departmentService;
    private final AnnouncementService announcementService;
    private final AuthService authService;
    private final MarksService marksService;

    @PostMapping("/users/faculty")
    public ResponseEntity<ApiResponse<UserResponse>> createFaculty(@Valid @RequestBody CreateUserRequest req) {
        return ResponseEntity.ok(ApiResponse.success("Faculty created", userService.createUser(req, User.Role.FACULTY)));
    }

    @PostMapping("/users/student")
    public ResponseEntity<ApiResponse<UserResponse>> createStudent(@Valid @RequestBody CreateUserRequest req) {
        return ResponseEntity.ok(ApiResponse.success("Student created", userService.createUser(req, User.Role.STUDENT)));
    }

    @GetMapping("/users/{role}")
    public ResponseEntity<ApiResponse<List<UserResponse>>> getUsersByRole(@PathVariable String role) {
        return ResponseEntity.ok(ApiResponse.success(userService.getUsersByRole(User.Role.valueOf(role.toUpperCase()))));
    }

    @DeleteMapping("/users/{userId}")
    public ResponseEntity<ApiResponse<?>> deleteUser(@PathVariable Long userId) {
        userService.deleteUser(userId, authService.getCurrentUserId());
        return ResponseEntity.ok(ApiResponse.success("User deleted", null));
    }

    @PostMapping("/subjects")
    public ResponseEntity<ApiResponse<Subject>> createSubject(@Valid @RequestBody CreateSubjectRequest req) {
        return ResponseEntity.ok(ApiResponse.success("Subject created", subjectService.create(req)));
    }

    @GetMapping("/subjects/all")
    public ResponseEntity<ApiResponse<List<Subject>>> getAllSubjects() {
        return ResponseEntity.ok(ApiResponse.success(subjectService.getAll()));
    }

    @GetMapping("/subjects/{deptId}")
    public ResponseEntity<ApiResponse<List<Subject>>> getSubjectsByDept(@PathVariable Long deptId) {
        return ResponseEntity.ok(ApiResponse.success(subjectService.getByDepartment(deptId)));
    }

    @PostMapping("/subjects/{subjectId}/assign/{facultyId}")
    public ResponseEntity<ApiResponse<?>> assignSubject(@PathVariable Long subjectId,
            @PathVariable Long facultyId, @RequestParam(defaultValue = "A") String section) {
        subjectService.assignToFaculty(facultyId, subjectId, section);
        return ResponseEntity.ok(ApiResponse.success("Subject assigned", null));
    }

    @DeleteMapping("/subjects/{subjectId}/assign/{facultyId}")
    public ResponseEntity<ApiResponse<?>> removeAssignment(@PathVariable Long subjectId,
            @PathVariable Long facultyId) {
        subjectService.removeAssignment(facultyId, subjectId);
        return ResponseEntity.ok(ApiResponse.success("Assignment removed", null));
    }

    @GetMapping("/subjects/{subjectId}/assignments")
    public ResponseEntity<ApiResponse<List<FacultySubject>>> getSubjectAssignments(@PathVariable Long subjectId) {
        return ResponseEntity.ok(ApiResponse.success(subjectService.getSubjectAssignments(subjectId)));
    }

    @PostMapping("/announcements")
    public ResponseEntity<ApiResponse<Announcement>> announce(@Valid @RequestBody AnnouncementRequest req) {
        return ResponseEntity.ok(ApiResponse.success(announcementService.create(authService.getCurrentUserId(), req)));
    }

    @GetMapping("/departments")
    public ResponseEntity<ApiResponse<List<Department>>> getDepartments() {
        return ResponseEntity.ok(ApiResponse.success(departmentService.getAll()));
    }

    @PostMapping("/users/{userId}/reset-password")
    public ResponseEntity<ApiResponse<UserResponse>> resetPassword(@PathVariable Long userId) {
        return ResponseEntity.ok(ApiResponse.success("Password reset", userService.resetPassword(userId)));
    }

    // Get subjects assigned to a specific faculty (HOD acting on behalf of faculty)
    @GetMapping("/faculty/{facultyId}/subjects")
    public ResponseEntity<ApiResponse<List<FacultySubject>>> getFacultySubjects(@PathVariable Long facultyId) {
        return ResponseEntity.ok(ApiResponse.success(subjectService.getFacultySubjects(facultyId)));
    }

    // Get students for a subject (HOD entering marks / taking attendance on behalf of faculty)
    @GetMapping("/faculty/subjects/{subjectId}/students")
    public ResponseEntity<ApiResponse<List<UserResponse>>> getStudentsForSubject(@PathVariable Long subjectId) {
        return ResponseEntity.ok(ApiResponse.success(marksService.getStudentsForSubject(subjectId)));
    }
}
