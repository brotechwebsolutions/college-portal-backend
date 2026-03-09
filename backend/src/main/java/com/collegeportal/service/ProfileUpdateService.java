package com.collegeportal.service;

import com.collegeportal.dto.request.ProfileUpdateReqRequest;
import com.collegeportal.entity.*;
import com.collegeportal.exception.ResourceNotFoundException;
import com.collegeportal.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.*;

@Service
@RequiredArgsConstructor
public class ProfileUpdateService {

    private final ProfileUpdateRequestRepository requestRepo;
    private final UserRepository userRepo;
    private final NotificationService notificationService;

    @Transactional
    public ProfileUpdateRequest submitRequest(Long userId, ProfileUpdateReqRequest req) {
        User user = userRepo.findById(userId).orElseThrow(() -> new ResourceNotFoundException("User not found"));
        String oldValue = getFieldValue(user, req.getFieldName());
        return requestRepo.save(ProfileUpdateRequest.builder()
                .user(user).fieldName(req.getFieldName())
                .oldValue(oldValue).newValue(req.getNewValue())
                .status(ProfileUpdateRequest.Status.PENDING).build());
    }

    @Transactional
    public void submitPictureRequest(Long userId) {
        User user = userRepo.findById(userId).orElseThrow();
        // Cancel previous pending picture requests
        requestRepo.findByUserId(userId).stream()
            .filter(r -> "profilePicture".equals(r.getFieldName()) && r.getStatus() == ProfileUpdateRequest.Status.PENDING)
            .forEach(r -> { r.setStatus(ProfileUpdateRequest.Status.REJECTED); requestRepo.save(r); });
        requestRepo.save(ProfileUpdateRequest.builder()
                .user(user).fieldName("profilePicture")
                .oldValue("existing").newValue("pending")
                .status(ProfileUpdateRequest.Status.PENDING).build());
    }

    public List<Map<String, Object>> getPendingPictureRequests() {
        List<ProfileUpdateRequest> reqs = requestRepo.findByFieldNameAndStatus("profilePicture", ProfileUpdateRequest.Status.PENDING);
        List<Map<String, Object>> result = new ArrayList<>();
        for (ProfileUpdateRequest r : reqs) {
            User u = r.getUser();
            Map<String, Object> m = new HashMap<>();
            m.put("requestId", r.getId());
            m.put("userId", u.getId());
            m.put("name", u.getName());
            m.put("email", u.getEmail());
            m.put("role", u.getRole());
            m.put("pendingPicture", u.getProfilePicturePending());
            m.put("currentPicture", u.getProfilePicture());
            m.put("requestedAt", r.getRequestedAt());
            result.add(m);
        }
        return result;
    }

    @Transactional
    public void approvePicture(Long userId, Long approverId) {
        User user = userRepo.findById(userId).orElseThrow();
        User approver = userRepo.findById(approverId).orElseThrow();
        user.setProfilePicture(user.getProfilePicturePending());
        user.setProfilePicturePending(null);
        userRepo.save(user);
        requestRepo.findByUserId(userId).stream()
            .filter(r -> "profilePicture".equals(r.getFieldName()) && r.getStatus() == ProfileUpdateRequest.Status.PENDING)
            .forEach(r -> { r.setStatus(ProfileUpdateRequest.Status.APPROVED); r.setApprovedBy(approver); requestRepo.save(r); });
        notificationService.createNotification(user, "Profile Picture Approved", "Your profile picture has been updated.");
    }

    @Transactional
    public void rejectPicture(Long userId, Long approverId) {
        User user = userRepo.findById(userId).orElseThrow();
        User approver = userRepo.findById(approverId).orElseThrow();
        user.setProfilePicturePending(null);
        userRepo.save(user);
        requestRepo.findByUserId(userId).stream()
            .filter(r -> "profilePicture".equals(r.getFieldName()) && r.getStatus() == ProfileUpdateRequest.Status.PENDING)
            .forEach(r -> { r.setStatus(ProfileUpdateRequest.Status.REJECTED); r.setApprovedBy(approver); requestRepo.save(r); });
        notificationService.createNotification(user, "Profile Picture Rejected", "Your profile picture change was not approved.");
    }

    public List<ProfileUpdateRequest> getPending() {
        return requestRepo.findByStatus(ProfileUpdateRequest.Status.PENDING);
    }

    public List<ProfileUpdateRequest> getUserRequests(Long userId) {
        return requestRepo.findByUserId(userId);
    }

    @Transactional
    public void approve(Long requestId, Long approverId) {
        ProfileUpdateRequest pur = requestRepo.findById(requestId).orElseThrow(() -> new ResourceNotFoundException("Request not found"));
        User approver = userRepo.findById(approverId).orElseThrow();
        applyUpdate(pur.getUser(), pur.getFieldName(), pur.getNewValue());
        pur.setStatus(ProfileUpdateRequest.Status.APPROVED);
        pur.setApprovedBy(approver);
        requestRepo.save(pur);
        notificationService.createNotification(pur.getUser(), "Profile Update Approved", "Your request to update " + pur.getFieldName() + " has been approved.");
    }

    @Transactional
    public void reject(Long requestId, Long approverId) {
        ProfileUpdateRequest pur = requestRepo.findById(requestId).orElseThrow(() -> new ResourceNotFoundException("Request not found"));
        User approver = userRepo.findById(approverId).orElseThrow();
        pur.setStatus(ProfileUpdateRequest.Status.REJECTED);
        pur.setApprovedBy(approver);
        requestRepo.save(pur);
        notificationService.createNotification(pur.getUser(), "Profile Update Rejected", "Your request to update " + pur.getFieldName() + " was rejected.");
    }

    private String getFieldValue(User user, String field) {
        return switch (field) {
            case "name" -> user.getName();
            case "phone" -> user.getPhone();
            case "address" -> user.getAddress();
            default -> "";
        };
    }

    private void applyUpdate(User user, String field, String value) {
        switch (field) {
            case "name" -> user.setName(value);
            case "phone" -> user.setPhone(value);
            case "address" -> user.setAddress(value);
        }
        userRepo.save(user);
    }
}
