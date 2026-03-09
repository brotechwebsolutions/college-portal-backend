package com.collegeportal.controller;

import com.collegeportal.dto.response.ApiResponse;
import com.collegeportal.entity.*;
import com.collegeportal.repository.*;
import com.collegeportal.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.time.format.DateTimeFormatter;
import java.util.*;

@RestController @RequestMapping("/api/grievances") @RequiredArgsConstructor
public class GrievanceController {

    private final GrievanceRepository repo;
    private final UserRepository userRepo;
    private final AuthService authService;

    @GetMapping
    public ResponseEntity<ApiResponse<?>> getAll(
            @RequestParam(required = false) String status) {
        String role = authService.getCurrentUser().getAuthorities()
            .stream().findFirst().map(a -> a.getAuthority()).orElse("");
        if (role.contains("ADMIN") || role.contains("HOD")) {
            List<Grievance> list = status != null && !status.equals("ALL")
                ? repo.findByStatusOrderByCreatedAtDesc(Grievance.GrievanceStatus.valueOf(status))
                : repo.findAllByOrderByCreatedAtDesc();
            return ResponseEntity.ok(ApiResponse.success(list));
        }
        // Students / Faculty see only their own
        return ResponseEntity.ok(ApiResponse.success(
            repo.findBySubmittedByIdOrderByCreatedAtDesc(authService.getCurrentUserId())));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<Grievance>> submit(@RequestBody Map<String, Object> body) {
        Long userId = authService.getCurrentUserId();
        User user = userRepo.findById(userId).orElseThrow();
        long count = repo.count() + 1;
        String ticket = "GRV-" + java.time.Year.now().getValue() + "-" + String.format("%04d", count);

        Grievance g = Grievance.builder()
            .submittedBy(user)
            .title(body.get("title").toString())
            .description(body.get("description").toString())
            .category(body.getOrDefault("category", "OTHER").toString())
            .priority(body.getOrDefault("priority", "MEDIUM").toString())
            .ticketNumber(ticket)
            .build();
        return ResponseEntity.ok(ApiResponse.success(repo.save(g)));
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<Grievance>> updateStatus(
            @PathVariable Long id, @RequestBody Map<String, Object> body) {
        Grievance g = repo.findById(id).orElseThrow();
        g.setStatus(Grievance.GrievanceStatus.valueOf(body.get("status").toString()));
        if (body.get("resolutionNote") != null) g.setResolutionNote(body.get("resolutionNote").toString());
        if (body.get("assignedTo") != null) {
            userRepo.findById(((Number) body.get("assignedTo")).longValue()).ifPresent(g::setAssignedTo);
        }
        return ResponseEntity.ok(ApiResponse.success(repo.save(g)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<?>> delete(@PathVariable Long id) {
        repo.deleteById(id);
        return ResponseEntity.ok(ApiResponse.success("Deleted", null));
    }

    @GetMapping("/stats")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getStats() {
        Map<String, Object> m = new LinkedHashMap<>();
        for (Grievance.GrievanceStatus s : Grievance.GrievanceStatus.values())
            m.put(s.name().toLowerCase(), repo.countByStatus(s));
        m.put("total", repo.count());
        return ResponseEntity.ok(ApiResponse.success(m));
    }
}
