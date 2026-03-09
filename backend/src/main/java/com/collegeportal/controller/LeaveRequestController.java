package com.collegeportal.controller;

import com.collegeportal.dto.response.ApiResponse;
import com.collegeportal.entity.LeaveRequest;
import com.collegeportal.entity.User;
import com.collegeportal.repository.LeaveRequestRepository;
import com.collegeportal.repository.UserRepository;
import com.collegeportal.service.AuthService;
import com.collegeportal.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/leave")
@RequiredArgsConstructor
public class LeaveRequestController {

    private final LeaveRequestRepository leaveRepo;
    private final UserRepository userRepo;
    private final AuthService authService;
    private final NotificationService notificationService;

    @PostMapping("/apply")
    @PreAuthorize("hasAnyRole('STUDENT','FACULTY','HOD')")
    public ResponseEntity<ApiResponse<LeaveRequest>> apply(@RequestBody Map<String,String> body) {
        Long userId = authService.getCurrentUserId();
        User user = userRepo.findById(userId).orElseThrow();

        LeaveRequest lr = LeaveRequest.builder()
                .user(user)
                .leaveType(body.getOrDefault("leaveType", "CASUAL"))
                .subject(body.getOrDefault("leaveType", "CASUAL") + " Leave")
                .fromDate(LocalDate.parse(body.get("fromDate")))
                .toDate(LocalDate.parse(body.get("toDate")))
                .reason(body.getOrDefault("reason", ""))
                .status(LeaveRequest.Status.PENDING)
                .build();
        return ResponseEntity.ok(ApiResponse.success("Leave applied", leaveRepo.save(lr)));
    }

    @GetMapping("/my")
    public ResponseEntity<ApiResponse<List<LeaveRequest>>> myLeaves() {
        return ResponseEntity.ok(ApiResponse.success(leaveRepo.findByUserId(authService.getCurrentUserId())));
    }

    @GetMapping("/all")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<List<LeaveRequest>>> all() {
        return ResponseEntity.ok(ApiResponse.success(leaveRepo.findAll()));
    }

    @PostMapping("/{id}/approve")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<?>> approve(@PathVariable Long id) {
        leaveRepo.findById(id).ifPresent(lr -> {
            User reviewer = userRepo.findById(authService.getCurrentUserId()).orElse(null);
            lr.setStatus(LeaveRequest.Status.APPROVED);
            lr.setReviewedBy(reviewer);
            leaveRepo.save(lr);
            notificationService.createNotification(lr.getUser(), "Leave Approved",
                "Your leave from " + lr.getFromDate() + " to " + lr.getToDate() + " was approved.");
        });
        return ResponseEntity.ok(ApiResponse.success("Approved", null));
    }

    @PostMapping("/{id}/reject")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<?>> reject(@PathVariable Long id) {
        leaveRepo.findById(id).ifPresent(lr -> {
            User reviewer = userRepo.findById(authService.getCurrentUserId()).orElse(null);
            lr.setStatus(LeaveRequest.Status.REJECTED);
            lr.setReviewedBy(reviewer);
            leaveRepo.save(lr);
            notificationService.createNotification(lr.getUser(), "Leave Rejected", "Your leave request was rejected.");
        });
        return ResponseEntity.ok(ApiResponse.success("Rejected", null));
    }
}
