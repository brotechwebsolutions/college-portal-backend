package com.collegeportal.service;

import com.collegeportal.dto.request.CreateDepartmentRequest;
import com.collegeportal.entity.*;
import com.collegeportal.exception.BadRequestException;
import com.collegeportal.exception.ResourceNotFoundException;
import com.collegeportal.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
@RequiredArgsConstructor
public class DepartmentService {

    private final DepartmentRepository departmentRepo;
    private final UserRepository userRepo;

    @Transactional
    public Department create(CreateDepartmentRequest req) {
        if (departmentRepo.existsByName(req.getName())) {
            throw new BadRequestException("Department already exists: " + req.getName());
        }
        User hod = null;
        if (req.getHodId() != null) {
            hod = userRepo.findById(req.getHodId())
                    .orElseThrow(() -> new ResourceNotFoundException("HOD not found"));
        }
        Department dept = Department.builder()
                .name(req.getName())
                .code(req.getCode())
                .description(req.getDescription())
                .hod(hod)
                .isActive(true)
                .build();
        return departmentRepo.save(dept);
    }

    public List<Department> getAll() {
        return departmentRepo.findAll();
    }

    public Department getById(Long id) {
        return departmentRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found"));
    }

    @Transactional
    public Department assignHod(Long deptId, Long hodId) {
        Department dept = getById(deptId);
        User hod = userRepo.findById(hodId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if (hod.getRole() != User.Role.HOD) {
            throw new BadRequestException("User is not an HOD");
        }
        dept.setHod(hod);
        return departmentRepo.save(dept);
    }
}
