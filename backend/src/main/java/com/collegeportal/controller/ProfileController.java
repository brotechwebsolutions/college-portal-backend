package com.collegeportal.controller;

import com.collegeportal.dto.request.ProfileUpdateReqRequest;
import com.collegeportal.dto.response.ApiResponse;
import com.collegeportal.dto.response.UserResponse;
import com.collegeportal.entity.ProfileUpdateRequest;
import com.collegeportal.entity.User;
import com.collegeportal.repository.UserRepository;
import com.collegeportal.service.AuthService;
import com.collegeportal.service.ProfileUpdateService;
import com.collegeportal.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/profile")
@RequiredArgsConstructor
public class ProfileController {

    private final AuthService authService;
    private final UserService userService;
    private final ProfileUpdateService profileUpdateService;
    private final UserRepository userRepository;

    @GetMapping
    public ResponseEntity<ApiResponse<UserResponse>> getProfile() {
        return ResponseEntity.ok(ApiResponse.success(userService.getUserById(authService.getCurrentUserId())));
    }

    @PostMapping("/update-request")
    public ResponseEntity<ApiResponse<ProfileUpdateRequest>> submitRequest(@Valid @RequestBody ProfileUpdateReqRequest req) {
        return ResponseEntity.ok(ApiResponse.success(profileUpdateService.submitRequest(authService.getCurrentUserId(), req)));
    }

    @GetMapping("/my-requests")
    public ResponseEntity<ApiResponse<List<ProfileUpdateRequest>>> myRequests() {
        return ResponseEntity.ok(ApiResponse.success(profileUpdateService.getUserRequests(authService.getCurrentUserId())));
    }

    @GetMapping("/pending-requests")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<List<ProfileUpdateRequest>>> pendingRequests() {
        return ResponseEntity.ok(ApiResponse.success(profileUpdateService.getPending()));
    }

    @PostMapping("/requests/{id}/approve")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<?>> approve(@PathVariable Long id) {
        profileUpdateService.approve(id, authService.getCurrentUserId());
        return ResponseEntity.ok(ApiResponse.success("Request approved", null));
    }

    @PostMapping("/requests/{id}/reject")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<?>> reject(@PathVariable Long id, @RequestBody(required = false) String reason) {
        profileUpdateService.reject(id, authService.getCurrentUserId());
        return ResponseEntity.ok(ApiResponse.success("Request rejected", null));
    }

    // ── PROFILE PICTURE ────────────────────────────────────────────────────────

    /**
     * First-time upload: user directly sets their picture.
     * Subsequent changes require approval flow.
     */
    @PostMapping("/picture/upload")
    public ResponseEntity<ApiResponse<?>> uploadPicture(@RequestBody Map<String, String> body) {
        Long userId = authService.getCurrentUserId();
        String base64 = body.get("image");
        if (base64 == null || base64.isBlank())
            return ResponseEntity.badRequest().body(ApiResponse.error("Image data required"));

        User user = userRepository.findById(userId).orElseThrow();

        if (user.getProfilePicture() == null) {
            // First-time: allow directly
            user.setProfilePicture(base64);
            userRepository.save(user);
            return ResponseEntity.ok(ApiResponse.success("Profile picture saved", null));
        } else {
            // Already has picture: put in pending, requires approval
            user.setProfilePicturePending(base64);
            userRepository.save(user);
            // Create a profile update request
            profileUpdateService.submitPictureRequest(userId);
            return ResponseEntity.ok(ApiResponse.success("Picture change request submitted for approval", null));
        }
    }

    @GetMapping("/picture/pending")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getPendingPictures() {
        return ResponseEntity.ok(ApiResponse.success(profileUpdateService.getPendingPictureRequests()));
    }

    @PostMapping("/picture/{userId}/approve")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<?>> approvePicture(@PathVariable Long userId) {
        profileUpdateService.approvePicture(userId, authService.getCurrentUserId());
        return ResponseEntity.ok(ApiResponse.success("Picture approved", null));
    }

    @PostMapping("/picture/{userId}/reject")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<?>> rejectPicture(@PathVariable Long userId) {
        profileUpdateService.rejectPicture(userId, authService.getCurrentUserId());
        return ResponseEntity.ok(ApiResponse.success("Picture rejected", null));
    }
}
