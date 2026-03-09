package com.collegeportal.controller;

import com.collegeportal.dto.request.*;
import com.collegeportal.dto.response.*;
import com.collegeportal.entity.*;
import com.collegeportal.repository.*;
import com.collegeportal.service.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.util.List;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminController {

    private final UserService userService;
    private final DepartmentService departmentService;
    private final SubjectService subjectService;
    private final BulkUploadService bulkUploadService;
    private final AuthService authService;
    private final UserRepository userRepo;
    private final SubjectRepository subjectRepo;
    private final DepartmentRepository deptRepo;

    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponse<DashboardStatsResponse>> getDashboard() {
        DashboardStatsResponse stats = DashboardStatsResponse.builder()
                .totalStudents(userRepo.countByRoleAndIsActiveTrue(User.Role.STUDENT))
                .totalFaculty(userRepo.countByRoleAndIsActiveTrue(User.Role.FACULTY))
                .totalDepartments(deptRepo.count())
                .totalSubjects(subjectRepo.count())
                .totalHods(userRepo.countByRoleAndIsActiveTrue(User.Role.HOD))
                .build();
        return ResponseEntity.ok(ApiResponse.success(stats));
    }

    @PostMapping("/departments")
    public ResponseEntity<ApiResponse<Department>> createDepartment(@Valid @RequestBody CreateDepartmentRequest req) {
        return ResponseEntity.ok(ApiResponse.success("Department created", departmentService.create(req)));
    }

    @GetMapping("/departments")
    public ResponseEntity<ApiResponse<List<Department>>> getDepartments() {
        return ResponseEntity.ok(ApiResponse.success(departmentService.getAll()));
    }

    @PutMapping("/departments/{deptId}/hod/{hodId}")
    public ResponseEntity<ApiResponse<Department>> assignHod(@PathVariable Long deptId, @PathVariable Long hodId) {
        return ResponseEntity.ok(ApiResponse.success("HOD assigned", departmentService.assignHod(deptId, hodId)));
    }

    @PostMapping("/users/hod")
    public ResponseEntity<ApiResponse<UserResponse>> createHod(@Valid @RequestBody CreateUserRequest req) {
        return ResponseEntity.ok(ApiResponse.success("HOD created", userService.createUser(req, User.Role.HOD)));
    }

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

    @PostMapping("/users/{userId}/reset-password")
    public ResponseEntity<ApiResponse<UserResponse>> resetPassword(@PathVariable Long userId) {
        return ResponseEntity.ok(ApiResponse.success("Password reset", userService.resetPassword(userId)));
    }

    @PostMapping("/bulk/upload")
    public ResponseEntity<ApiResponse<?>> bulkUpload(@RequestParam("file") MultipartFile file,
                                                      @RequestParam("role") String role) {
        return ResponseEntity.ok(ApiResponse.success(bulkUploadService.bulkUpload(file, User.Role.valueOf(role.toUpperCase()))));
    }

    @GetMapping("/subjects")
    public ResponseEntity<ApiResponse<List<Subject>>> getAllSubjects() {
        return ResponseEntity.ok(ApiResponse.success(subjectService.getAll()));
    }

    @PostMapping("/subjects")
    public ResponseEntity<ApiResponse<Subject>> createSubject(@Valid @RequestBody CreateSubjectRequest req) {
        return ResponseEntity.ok(ApiResponse.success("Subject created", subjectService.create(req)));
    }

    @PostMapping("/subjects/{subjectId}/assign/{facultyId}")
    public ResponseEntity<ApiResponse<?>> assignSubjectAdmin(@PathVariable Long subjectId,
            @PathVariable Long facultyId, @RequestParam(defaultValue = "A") String section) {
        subjectService.assignToFaculty(facultyId, subjectId, section);
        return ResponseEntity.ok(ApiResponse.success("Subject assigned", null));
    }
}
