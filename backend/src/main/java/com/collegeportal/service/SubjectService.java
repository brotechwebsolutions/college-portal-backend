package com.collegeportal.service;

import com.collegeportal.dto.request.CreateSubjectRequest;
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
public class SubjectService {

    private final SubjectRepository subjectRepo;
    private final DepartmentRepository deptRepo;
    private final FacultySubjectRepository facultySubjectRepo;
    private final UserRepository userRepo;

    @Transactional
    public Subject create(CreateSubjectRequest req) {
        if (subjectRepo.existsByCode(req.getCode()))
            throw new BadRequestException("Subject code already exists: " + req.getCode());
        Department dept = deptRepo.findById(req.getDepartmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Department not found"));
        return subjectRepo.save(Subject.builder()
                .name(req.getName()).code(req.getCode())
                .semester(req.getSemester()).credits(req.getCredits())
                .department(dept).build());
    }

    public List<Subject> getByDepartment(Long deptId) {
        return subjectRepo.findByDepartmentId(deptId);
    }

    public List<Subject> getAll() {
        return subjectRepo.findAll();
    }

    @Transactional
    public void assignToFaculty(Long facultyId, Long subjectId, String section) {
        if (facultySubjectRepo.existsByFacultyIdAndSubjectId(facultyId, subjectId))
            throw new BadRequestException("Subject already assigned to this faculty");
        User faculty = userRepo.findById(facultyId)
                .orElseThrow(() -> new ResourceNotFoundException("Faculty not found"));
        Subject subject = subjectRepo.findById(subjectId)
                .orElseThrow(() -> new ResourceNotFoundException("Subject not found"));
        facultySubjectRepo.save(FacultySubject.builder()
                .faculty(faculty).subject(subject).section(section).build());
    }

    @Transactional
    public void removeAssignment(Long facultyId, Long subjectId) {
        facultySubjectRepo.findByFacultyIdAndSubjectId(facultyId, subjectId)
                .ifPresent(facultySubjectRepo::delete);
    }

    public List<FacultySubject> getFacultySubjects(Long facultyId) {
        return facultySubjectRepo.findByFacultyId(facultyId);
    }

    public List<FacultySubject> getSubjectAssignments(Long subjectId) {
        return facultySubjectRepo.findBySubjectId(subjectId);
    }
}
