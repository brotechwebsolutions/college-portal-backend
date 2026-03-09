package com.collegeportal.controller;

import com.collegeportal.dto.response.ApiResponse;
import com.collegeportal.entity.*;
import com.collegeportal.repository.*;
import com.collegeportal.service.AuthService;
import lombok.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/fees")
@RequiredArgsConstructor
public class FeeController {

    private final FeeRepository feeRepo;
    private final UserRepository userRepo;
    private final AuthService auth;

    @GetMapping("/all")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<List<Map<String,Object>>>> getAll() {
        return ResponseEntity.ok(ApiResponse.success(feeRepo.findAll().stream().map(this::toMap).collect(Collectors.toList())));
    }

    @GetMapping("/my")
    public ResponseEntity<ApiResponse<List<Map<String,Object>>>> getMy() {
        Long uid = auth.getCurrentUserId();
        return ResponseEntity.ok(ApiResponse.success(feeRepo.findByStudentId(uid).stream().map(this::toMap).collect(Collectors.toList())));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<Map<String,Object>>>> getFees() {
        Long uid = auth.getCurrentUserId();
        User u = userRepo.findById(uid).orElseThrow();
        List<Fee> fees = (u.getRole()==User.Role.ADMIN||u.getRole()==User.Role.HOD)
                ? feeRepo.findAll()
                : feeRepo.findByStudentId(uid);
        return ResponseEntity.ok(ApiResponse.success(fees.stream().map(this::toMap).collect(Collectors.toList())));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<Map<String,Object>>> create(@RequestBody Map<String,Object> body) {
        Fee.FeeBuilder builder = Fee.builder()
                .feeType((String)body.getOrDefault("feeType","TUITION"))
                .amount(((Number)body.get("amount")).doubleValue())
                .description((String)body.get("description"));

        if (body.get("dueDate") != null && !body.get("dueDate").toString().isEmpty())
            builder.dueDate(LocalDate.parse(body.get("dueDate").toString()));

        if (body.get("studentId") != null) {
            Long sId = Long.parseLong(body.get("studentId").toString());
            userRepo.findById(sId).ifPresent(builder::student);
        }

        return ResponseEntity.ok(ApiResponse.success(toMap(feeRepo.save(builder.build()))));
    }

    @PostMapping("/{id}/mark-paid")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<?>> markPaid(@PathVariable Long id) {
        feeRepo.findById(id).ifPresent(f -> {
            f.setStatus(Fee.Status.PAID); f.setPaidDate(LocalDate.now()); feeRepo.save(f);
        });
        return ResponseEntity.ok(ApiResponse.success("Marked as paid", null));
    }

    @PostMapping("/{id}/pay")
    public ResponseEntity<ApiResponse<?>> pay(@PathVariable Long id) {
        Long uid = auth.getCurrentUserId();
        feeRepo.findById(id).ifPresent(f -> {
            // Students can only pay their own fees
            if (f.getStudent() != null && f.getStudent().getId().equals(uid)) {
                f.setStatus(Fee.Status.PAID); f.setPaidDate(LocalDate.now()); feeRepo.save(f);
            }
        });
        return ResponseEntity.ok(ApiResponse.success("Payment recorded", null));
    }

    private Map<String,Object> toMap(Fee f) {
        Map<String,Object> m = new HashMap<>();
        m.put("id", f.getId());
        m.put("feeType", f.getFeeType());
        m.put("amount", f.getAmount());
        m.put("dueDate", f.getDueDate());
        m.put("description", f.getDescription());
        m.put("status", f.getStatus());
        m.put("paidDate", f.getPaidDate());
        if (f.getStudent() != null) {
            Map<String,Object> student = new HashMap<>();
            student.put("id", f.getStudent().getId());
            student.put("name", f.getStudent().getName());
            student.put("email", f.getStudent().getEmail());
            m.put("student", student);
        }
        return m;
    }
}
