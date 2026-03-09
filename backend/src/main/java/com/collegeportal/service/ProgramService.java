package com.collegeportal.service;

import com.collegeportal.dto.request.CreateProgramRequest;
import com.collegeportal.dto.request.MapSubjectToProgramRequest;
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
public class ProgramService {

    private final ProgramRepository programRepo;
    private final ProgramSubjectRepository programSubjectRepo;
    private final SubjectRepository subjectRepo;
    private final DepartmentRepository deptRepo;
    private final StudentElectiveRepository electiveRepo;
    private final UserRepository userRepo;
    private final FacultySubjectRepository facultySubjectRepo;

    // ── PROGRAMS ──────────────────────────────────────────────

    @Transactional
    public Program createProgram(CreateProgramRequest req) {
        if (programRepo.existsByCode(req.getCode().toUpperCase()))
            throw new BadRequestException("Program code already exists: " + req.getCode());
        if (programRepo.existsByName(req.getName()))
            throw new BadRequestException("Program name already exists: " + req.getName());

        Program.ProgramBuilder builder = Program.builder()
                .name(req.getName())
                .code(req.getCode().toUpperCase())
                .description(req.getDescription())
                .totalSemesters(req.getTotalSemesters())
                .duration(req.getDuration());

        if (req.getDepartmentId() != null) {
            Department dept = deptRepo.findById(req.getDepartmentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Department not found"));
            builder.department(dept);
        }

        return programRepo.save(builder.build());
    }

    public List<Program> getAllPrograms() {
        return programRepo.findByIsActiveTrue();
    }

    public Program getProgramById(Long id) {
        return programRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Program not found: " + id));
    }

    @Transactional
    public Program updateProgram(Long id, CreateProgramRequest req) {
        Program p = getProgramById(id);
        p.setName(req.getName());
        p.setDescription(req.getDescription());
        p.setTotalSemesters(req.getTotalSemesters());
        p.setDuration(req.getDuration());
        if (req.getDepartmentId() != null) {
            Department dept = deptRepo.findById(req.getDepartmentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Department not found"));
            p.setDepartment(dept);
        }
        return programRepo.save(p);
    }

    @Transactional
    public void deleteProgram(Long id) {
        Program p = getProgramById(id);
        p.setActive(false);
        programRepo.save(p);
    }

    // ── SUBJECT MAPPING ───────────────────────────────────────

    @Transactional
    public ProgramSubject mapSubjectToProgram(Long programId, MapSubjectToProgramRequest req) {
        if (programSubjectRepo.existsByProgramIdAndSubjectId(programId, req.getSubjectId()))
            throw new BadRequestException("This subject is already mapped to this program");

        Program program = getProgramById(programId);
        Subject subject = subjectRepo.findById(req.getSubjectId())
                .orElseThrow(() -> new ResourceNotFoundException("Subject not found"));

        if (req.getSemester() < 1 || req.getSemester() > program.getTotalSemesters())
            throw new BadRequestException("Semester must be between 1 and " + program.getTotalSemesters());

        ProgramSubject.SubjectType type;
        try {
            type = ProgramSubject.SubjectType.valueOf(req.getSubjectType().toUpperCase());
        } catch (Exception e) {
            type = ProgramSubject.SubjectType.CORE;
        }

        return programSubjectRepo.save(ProgramSubject.builder()
                .program(program)
                .subject(subject)
                .semester(req.getSemester())
                .subjectType(type)
                .build());
    }

    @Transactional
    public void unmapSubject(Long programId, Long subjectId) {
        programSubjectRepo.deleteByProgramIdAndSubjectId(programId, subjectId);
    }

    public List<ProgramSubject> getProgramSubjects(Long programId) {
        return programSubjectRepo.findByProgramId(programId);
    }

    public List<ProgramSubject> getProgramSubjectsBySemester(Long programId, int semester) {
        return programSubjectRepo.findByProgramIdAndSemesterAndIsActiveTrue(programId, semester);
    }

    // ── STUDENT ELECTIVES ─────────────────────────────────────

    @Transactional
    public StudentElective enrollElective(Long studentId, Long programSubjectId) {
        if (electiveRepo.existsByStudentIdAndProgramSubjectId(studentId, programSubjectId))
            throw new BadRequestException("Already enrolled in this elective");

        ProgramSubject ps = programSubjectRepo.findById(programSubjectId)
                .orElseThrow(() -> new ResourceNotFoundException("Program subject not found"));

        if (ps.getSubjectType() != ProgramSubject.SubjectType.ELECTIVE)
            throw new BadRequestException("This subject is not an elective");

        User student = userRepo.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));

        return electiveRepo.save(StudentElective.builder()
                .student(student)
                .programSubject(ps)
                .build());
    }

    @Transactional
    public void dropElective(Long studentId, Long programSubjectId) {
        electiveRepo.deleteByStudentIdAndProgramSubjectId(studentId, programSubjectId);
    }

    public List<StudentElective> getStudentElectives(Long studentId) {
        return electiveRepo.findByStudentId(studentId);
    }

    /**
     * Get all subjects for a student:
     * - All CORE + LAB subjects mapped to their program + current semester
     * - Plus their chosen ELECTIVE subjects
     */
    public List<ProgramSubject> getStudentSubjects(Long programId, int semester) {
        return programSubjectRepo.findByProgramIdAndSemesterAndIsActiveTrue(programId, semester);
    }

    /**
     * Get full program structure: Map<semesterNumber, List<ProgramSubject>>
     */
    public java.util.Map<Integer, List<ProgramSubject>> getProgramStructure(Long programId) {
        Program program = getProgramById(programId);
        java.util.Map<Integer, List<ProgramSubject>> structure = new java.util.LinkedHashMap<>();
        for (int sem = 1; sem <= program.getTotalSemesters(); sem++) {
            structure.put(sem, programSubjectRepo.findByProgramIdAndSemesterAndIsActiveTrue(programId, sem));
        }
        return structure;
    }

    /**
     * Assign a faculty member to a program subject (creates FacultySubject link)
     */
    @Transactional
    public void assignFacultyToProgramSubject(Long programSubjectId, Long facultyId, String section) {
        ProgramSubject ps = programSubjectRepo.findById(programSubjectId)
                .orElseThrow(() -> new ResourceNotFoundException("Program subject not found"));
        User faculty = userRepo.findById(facultyId)
                .orElseThrow(() -> new ResourceNotFoundException("Faculty not found"));
        // Use existing FacultySubject mechanism
        Long subjectId = ps.getSubject().getId();
        if (!facultySubjectRepo.existsByFacultyIdAndSubjectId(facultyId, subjectId)) {
            facultySubjectRepo.save(com.collegeportal.entity.FacultySubject.builder()
                    .faculty(faculty)
                    .subject(ps.getSubject())
                    .section(section)
                    .build());
        }
    }

    @Transactional
    public void removeFacultyFromProgramSubject(Long programSubjectId, Long facultyId) {
        ProgramSubject ps = programSubjectRepo.findById(programSubjectId)
                .orElseThrow(() -> new ResourceNotFoundException("Program subject not found"));
        facultySubjectRepo.findByFacultyIdAndSubjectId(facultyId, ps.getSubject().getId())
                .ifPresent(facultySubjectRepo::delete);
    }

    public List<com.collegeportal.entity.FacultySubject> getFacultyForProgramSubject(Long programSubjectId) {
        ProgramSubject ps = programSubjectRepo.findById(programSubjectId)
                .orElseThrow(() -> new ResourceNotFoundException("Program subject not found"));
        return facultySubjectRepo.findBySubjectId(ps.getSubject().getId());
    }

    @Transactional
    public ProgramSubject updateProgramSubject(Long programSubjectId, MapSubjectToProgramRequest req) {
        ProgramSubject ps = programSubjectRepo.findById(programSubjectId)
                .orElseThrow(() -> new ResourceNotFoundException("Program subject not found"));
        if (req.getSemester() != null) ps.setSemester(req.getSemester());
        if (req.getSubjectType() != null) {
            try {
                ps.setSubjectType(ProgramSubject.SubjectType.valueOf(req.getSubjectType().toUpperCase()));
            } catch (Exception ignored) {}
        }
        return programSubjectRepo.save(ps);
    }
}

