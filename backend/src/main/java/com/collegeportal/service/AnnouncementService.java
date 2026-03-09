package com.collegeportal.service;

import com.collegeportal.dto.request.AnnouncementRequest;
import com.collegeportal.entity.*;
import com.collegeportal.exception.ResourceNotFoundException;
import com.collegeportal.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AnnouncementService {

    private final AnnouncementRepository announcementRepo;
    private final DepartmentRepository deptRepo;
    private final UserRepository userRepo;

    @Transactional
    public Announcement create(Long userId, AnnouncementRequest req) {
        User user = userRepo.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        Department dept = null;
        if (req.getDepartmentId() != null) {
            dept = deptRepo.findById(req.getDepartmentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Department not found"));
        }
        Announcement a = Announcement.builder()
                .title(req.getTitle())
                .content(req.getContent())
                .type(req.getType() != null ? req.getType() : "GENERAL")
                .postedBy(user)
                .department(dept)
                .isGlobal(req.isGlobal())
                .build();
        return announcementRepo.save(a);
    }

    public List<Announcement> getAll() {
        return announcementRepo.findAllByOrderByCreatedAtDesc();
    }

    public List<Announcement> getGlobal() {
        return announcementRepo.findByIsGlobalTrueOrderByCreatedAtDesc();
    }

    public List<Announcement> getDepartmental(Long deptId) {
        return announcementRepo.findGlobalAndDepartmental(deptId);
    }

    @Transactional
    public void delete(Long id) {
        if (!announcementRepo.existsById(id)) {
            throw new ResourceNotFoundException("Announcement not found");
        }
        announcementRepo.deleteById(id);
    }
}
