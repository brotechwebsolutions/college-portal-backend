package com.collegeportal.controller;

import com.collegeportal.dto.response.ApiResponse;
import com.collegeportal.entity.*;
import com.collegeportal.repository.*;
import com.collegeportal.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.*;

@RestController @RequestMapping("/api/certificates") @RequiredArgsConstructor
public class CertificateController {

    private final CertificateRequestRepository repo;
    private final UserRepository userRepo;
    private final StudentDetailsRepository studentDetailsRepo;
    private final AuthService authService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<CertificateRequest>>> getAll(
            @RequestParam(required = false) String status) {
        String role = authService.getCurrentUser().getAuthorities()
            .stream().findFirst().map(a -> a.getAuthority()).orElse("");
        if (role.contains("ADMIN") || role.contains("HOD")) {
            List<CertificateRequest> list = status != null && !status.equals("ALL")
                ? repo.findByStatusOrderByCreatedAtDesc(CertificateRequest.CertStatus.valueOf(status))
                : repo.findAllByOrderByCreatedAtDesc();
            return ResponseEntity.ok(ApiResponse.success(list));
        }
        return ResponseEntity.ok(ApiResponse.success(
            repo.findByStudentIdOrderByCreatedAtDesc(authService.getCurrentUserId())));
    }

    @PostMapping
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<ApiResponse<CertificateRequest>> request(@RequestBody Map<String, Object> body) {
        Long userId = authService.getCurrentUserId();
        long count  = repo.count() + 1;
        String num  = "CERT-" + java.time.Year.now().getValue() + "-" + String.format("%04d", count);

        CertificateRequest req = CertificateRequest.builder()
            .student(userRepo.findById(userId).orElseThrow())
            .certType(body.get("certType").toString())
            .purpose(body.get("purpose") != null ? body.get("purpose").toString() : null)
            .copiesRequired(body.get("copiesRequired") != null ? ((Number) body.get("copiesRequired")).intValue() : 1)
            .requestNumber(num)
            .build();
        return ResponseEntity.ok(ApiResponse.success(repo.save(req)));
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<CertificateRequest>> updateStatus(
            @PathVariable Long id, @RequestBody Map<String, Object> body) {
        CertificateRequest req = repo.findById(id).orElseThrow();
        req.setStatus(CertificateRequest.CertStatus.valueOf(body.get("status").toString()));
        if (body.get("adminRemarks") != null) req.setAdminRemarks(body.get("adminRemarks").toString());
        if (body.get("readyDate") != null)
            req.setReadyDate(LocalDate.parse(body.get("readyDate").toString()));
        Long uid = authService.getCurrentUserId();
        userRepo.findById(uid).ifPresent(req::setApprovedBy);
        // Auto-set readyDate when status moves to READY
        if (req.getStatus() == CertificateRequest.CertStatus.READY && req.getReadyDate() == null)
            req.setReadyDate(LocalDate.now());
        return ResponseEntity.ok(ApiResponse.success(repo.save(req)));
    }

    /** Returns enriched certificate data for PDF generation */
    @GetMapping("/{id}/data")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getCertificateData(@PathVariable Long id) {
        CertificateRequest req = repo.findById(id).orElseThrow();
        Long currentUserId = authService.getCurrentUserId();
        // Students can only get their own; admins/hod can get any
        String role = authService.getCurrentUser().getAuthorities()
            .stream().findFirst().map(a -> a.getAuthority()).orElse("");
        if (!role.contains("ADMIN") && !role.contains("HOD") &&
            !req.getStudent().getId().equals(currentUserId)) {
            return ResponseEntity.status(403).body(ApiResponse.<Map<String,Object>>builder()
                .success(false).message("Access denied").build());
        }
        // Only READY or DELIVERED certs can be downloaded by students
        if ((role.contains("STUDENT") || !role.contains("ADMIN") && !role.contains("HOD")) &&
            req.getStatus() != CertificateRequest.CertStatus.READY &&
            req.getStatus() != CertificateRequest.CertStatus.DELIVERED) {
            return ResponseEntity.badRequest().body(ApiResponse.<Map<String,Object>>builder()
                .success(false).message("Certificate is not ready yet").build());
        }

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("requestNumber", req.getRequestNumber());
        data.put("certType", req.getCertType());
        data.put("purpose", req.getPurpose());
        data.put("status", req.getStatus());
        data.put("readyDate", req.getReadyDate());
        data.put("adminRemarks", req.getAdminRemarks());
        data.put("createdAt", req.getCreatedAt());
        data.put("copiesRequired", req.getCopiesRequired());

        // Student info
        User student = req.getStudent();
        Map<String, Object> studentInfo = new LinkedHashMap<>();
        studentInfo.put("id", student.getId());
        studentInfo.put("name", student.getName());
        studentInfo.put("email", student.getEmail());
        studentInfo.put("phone", student.getPhone());
        // Include profile picture for certificate
        if (student.getProfilePicture() != null && !student.getProfilePicture().isEmpty())
            studentInfo.put("profilePicture", student.getProfilePicture());
        data.put("student", studentInfo);

        // Student academic details
        studentDetailsRepo.findByUserId(student.getId()).ifPresent(sd -> {
            studentInfo.put("rollNumber", sd.getRollNumber());
            studentInfo.put("batch", sd.getBatch());
            studentInfo.put("semester", sd.getSemester());
            studentInfo.put("section", sd.getSection());
            studentInfo.put("enrollmentId", sd.getEnrollmentId());
            if (sd.getDepartment() != null) {
                Map<String, Object> dept = new LinkedHashMap<>();
                dept.put("id", sd.getDepartment().getId());
                dept.put("name", sd.getDepartment().getName());
                dept.put("code", sd.getDepartment().getCode());
                // HOD name for signature
                if (sd.getDepartment().getHod() != null)
                    dept.put("hodName", sd.getDepartment().getHod().getName());
                data.put("department", dept);
            }
            if (sd.getProgram() != null) {
                Map<String, Object> prog = new LinkedHashMap<>();
                prog.put("id", sd.getProgram().getId());
                prog.put("name", sd.getProgram().getName());
                prog.put("code", sd.getProgram().getCode());
                prog.put("duration", sd.getProgram().getDuration());
                prog.put("totalSemesters", sd.getProgram().getTotalSemesters());
                data.put("program", prog);
            }
        });

        // Approver info
        if (req.getApprovedBy() != null) {
            Map<String, Object> approver = new LinkedHashMap<>();
            approver.put("name", req.getApprovedBy().getName());
            approver.put("role", req.getApprovedBy().getRole());
            data.put("approvedBy", approver);
        }

        return ResponseEntity.ok(ApiResponse.success(data));
    }

    @GetMapping("/stats")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> stats() {
        Map<String, Object> m = new LinkedHashMap<>();
        for (CertificateRequest.CertStatus s : CertificateRequest.CertStatus.values())
            m.put(s.name().toLowerCase(), repo.countByStatus(s));
        m.put("total", repo.count());
        return ResponseEntity.ok(ApiResponse.success(m));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<?>> delete(@PathVariable Long id) {
        repo.deleteById(id);
        return ResponseEntity.ok(ApiResponse.success("Deleted", null));
    }
}
