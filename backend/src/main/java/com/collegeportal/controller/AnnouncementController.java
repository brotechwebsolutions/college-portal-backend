package com.collegeportal.controller;

import com.collegeportal.dto.request.AnnouncementRequest;
import com.collegeportal.dto.response.ApiResponse;
import com.collegeportal.entity.Announcement;
import com.collegeportal.service.AnnouncementService;
import com.collegeportal.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/announcements")
@RequiredArgsConstructor
public class AnnouncementController {

    private final AnnouncementService announcementService;
    private final AuthService authService;

    @GetMapping("/global")
    public ResponseEntity<ApiResponse<List<Announcement>>> getGlobal() {
        return ResponseEntity.ok(ApiResponse.success(announcementService.getGlobal()));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<Announcement>>> getAll() {
        return ResponseEntity.ok(ApiResponse.success(announcementService.getAll()));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','HOD','FACULTY')")
    public ResponseEntity<ApiResponse<Announcement>> create(@RequestBody AnnouncementRequest req) {
        return ResponseEntity.ok(ApiResponse.success(announcementService.create(authService.getCurrentUserId(), req)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<?>> delete(@PathVariable Long id) {
        announcementService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Deleted", null));
    }
}
