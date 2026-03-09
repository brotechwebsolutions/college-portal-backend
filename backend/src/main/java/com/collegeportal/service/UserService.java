package com.collegeportal.service;

import com.collegeportal.dto.request.CreateUserRequest;
import com.collegeportal.dto.response.UserResponse;
import com.collegeportal.entity.*;
import com.collegeportal.exception.BadRequestException;
import com.collegeportal.exception.ResourceNotFoundException;
import com.collegeportal.repository.*;
import com.collegeportal.util.PasswordGenerator;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Service @RequiredArgsConstructor @Slf4j
public class UserService {

    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final FacultyDetailsRepository facultyDetailsRepository;
    private final StudentDetailsRepository studentDetailsRepository;
    private final FacultySubjectRepository facultySubjectRepository;
    private final ProgramRepository programRepository;
    private final PasswordEncoder passwordEncoder;
    private final PasswordGenerator passwordGenerator;
    private final NotificationService notificationService;

    private String generateEmployeeId() {
        int year = LocalDate.now().getYear();
        long count = facultyDetailsRepository.count() + 1;
        return String.format("EMP%d%03d", year, count);
    }

    private String generateEnrollmentId() {
        int year = LocalDate.now().getYear();
        long count = studentDetailsRepository.count() + 1;
        return String.format("ENR%d%04d", year, count);
    }

    @Transactional
    public UserResponse createUser(CreateUserRequest req, User.Role role) {
        if (userRepository.existsByEmail(req.getEmail()))
            throw new BadRequestException("Email already exists: " + req.getEmail());

        String rawPassword = passwordGenerator.generate();
        User user = User.builder()
                .email(req.getEmail()).name(req.getName()).phone(req.getPhone())
                .password(passwordEncoder.encode(rawPassword))
                .role(role).isFirstLogin(true).isActive(true).tempPassword(rawPassword)
                .build();
        userRepository.save(user);

        Department dept = null;
        if (req.getDepartmentId() != null)
            dept = departmentRepository.findById(req.getDepartmentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Department not found"));

        String generatedId = null;
        if (role == User.Role.FACULTY || role == User.Role.HOD || role == User.Role.ADMIN) {
            generatedId = generateEmployeeId();
            facultyDetailsRepository.save(FacultyDetails.builder()
                    .user(user).department(dept)
                    .designation(req.getDesignation()).qualification(req.getQualification())
                    .employeeId(generatedId).section(req.getSectionFaculty()).build());
        } else if (role == User.Role.STUDENT) {
            generatedId = generateEnrollmentId();
            Program program = null;
            if (req.getProgramId() != null)
                program = programRepository.findById(req.getProgramId()).orElse(null);

            studentDetailsRepository.save(StudentDetails.builder()
                    .user(user).department(dept).program(program)
                    .semester(req.getSemester() != null ? req.getSemester() : 1)
                    .section(req.getSection()).rollNumber(req.getRollNumber())
                    .batch(req.getBatch()).enrollmentId(generatedId).build());
        }

        String idType = role == User.Role.STUDENT ? "Enrollment ID" : "Employee ID";
        notificationService.createNotification(user, "Welcome to College Portal",
                "Your account is ready. " + idType + ": " + generatedId + " | Temp Password: " + rawPassword);
        log.info("Created {} {} id={} pw={}", role, req.getEmail(), generatedId, rawPassword);

        UserResponse res = buildResponse(user);
        res.setTempPassword(rawPassword);
        res.setGeneratedId(generatedId);
        return res;
    }

    public List<UserResponse> getUsersByRole(User.Role role) {
        return userRepository.findByRole(role).stream().map(u -> {
            UserResponse r = buildResponse(u);
            if (role == User.Role.STUDENT) {
                studentDetailsRepository.findByUserId(u.getId()).ifPresent(sd -> {
                    r.setGeneratedId(sd.getEnrollmentId());
                    r.setDepartmentName(sd.getDepartment() != null ? sd.getDepartment().getName() : null);
                    r.setDepartmentId(sd.getDepartment() != null ? sd.getDepartment().getId() : null);
                    r.setProgramId(sd.getProgram() != null ? sd.getProgram().getId() : null);
                    r.setProgramName(sd.getProgram() != null ? sd.getProgram().getName() : null);
                    r.setSemester(sd.getSemester()); r.setSection(sd.getSection());
                    r.setRollNumber(sd.getRollNumber()); r.setBatch(sd.getBatch());
                });
            } else {
                facultyDetailsRepository.findByUserId(u.getId()).ifPresent(fd -> {
                    r.setGeneratedId(fd.getEmployeeId());
                    r.setDepartmentName(fd.getDepartment() != null ? fd.getDepartment().getName() : null);
                    r.setDepartmentId(fd.getDepartment() != null ? fd.getDepartment().getId() : null);
                    r.setDesignation(fd.getDesignation()); r.setQualification(fd.getQualification());
                    r.setSubjectCount(facultySubjectRepository.findByFacultyId(u.getId()).size());
                });
            }
            return r;
        }).collect(Collectors.toList());
    }

    public UserResponse getUserById(Long id) {
        User user = userRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("User not found"));
        UserResponse res = buildResponse(user);
        if (user.getRole() == User.Role.STUDENT) {
            studentDetailsRepository.findByUserId(id).ifPresent(sd -> {
                res.setGeneratedId(sd.getEnrollmentId());
                res.setDepartmentName(sd.getDepartment() != null ? sd.getDepartment().getName() : null);
                res.setDepartmentId(sd.getDepartment() != null ? sd.getDepartment().getId() : null);
                res.setProgramId(sd.getProgram() != null ? sd.getProgram().getId() : null);
                res.setProgramName(sd.getProgram() != null ? sd.getProgram().getName() : null);
                res.setSemester(sd.getSemester()); res.setSection(sd.getSection());
                res.setRollNumber(sd.getRollNumber()); res.setBatch(sd.getBatch());
            });
        } else {
            facultyDetailsRepository.findByUserId(id).ifPresent(fd -> {
                res.setGeneratedId(fd.getEmployeeId());
                res.setDepartmentName(fd.getDepartment() != null ? fd.getDepartment().getName() : null);
                res.setDepartmentId(fd.getDepartment() != null ? fd.getDepartment().getId() : null);
                res.setDesignation(fd.getDesignation()); res.setQualification(fd.getQualification());
                res.setSubjectCount(facultySubjectRepository.findByFacultyId(id).size());
            });
        }
        return res;
    }

    @Transactional
    public void deleteUser(Long userId, Long currentUserId) {
        if (userId.equals(currentUserId)) throw new BadRequestException("Cannot delete yourself");
        User user = userRepository.findById(userId).orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if (user.getRole() == User.Role.FACULTY || user.getRole() == User.Role.HOD) {
            facultySubjectRepository.deleteByFacultyId(userId);
            facultyDetailsRepository.findByUserId(userId).ifPresent(facultyDetailsRepository::delete);
        } else if (user.getRole() == User.Role.STUDENT) {
            studentDetailsRepository.findByUserId(userId).ifPresent(studentDetailsRepository::delete);
        }
        userRepository.delete(user);
        log.info("Deleted user id={} by admin={}", userId, currentUserId);
    }

    @Transactional
    public UserResponse resetPassword(Long userId) {
        User user = userRepository.findById(userId).orElseThrow(() -> new ResourceNotFoundException("User not found"));
        String newPw = passwordGenerator.generate();
        user.setPassword(passwordEncoder.encode(newPw)); user.setFirstLogin(true); user.setTempPassword(newPw);
        userRepository.save(user);
        notificationService.createNotification(user, "Password Reset", "New temp password: " + newPw);
        UserResponse res = buildResponse(user);
        res.setTempPassword(newPw);
        return res;
    }

    private UserResponse buildResponse(User u) {
        UserResponse r = new UserResponse();
        r.setId(u.getId()); r.setEmail(u.getEmail()); r.setName(u.getName());
        r.setPhone(u.getPhone()); r.setAddress(u.getAddress());
        r.setRole(u.getRole().name()); r.setFirstLogin(u.isFirstLogin());
        r.setActive(u.isActive()); r.setCreatedAt(u.getCreatedAt());
        r.setProfilePicture(u.getProfilePicture());
        r.setHasProfilePicture(u.getProfilePicture() != null && !u.getProfilePicture().isBlank());
        return r;
    }
}
