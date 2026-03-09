package com.collegeportal.service;

import com.collegeportal.dto.request.MarksRequest;
import com.collegeportal.dto.response.UserResponse;
import com.collegeportal.entity.*;
import com.collegeportal.exception.ResourceNotFoundException;
import com.collegeportal.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class MarksService {

    private final MarksRepository marksRepo;
    private final UserRepository userRepo;
    private final SubjectRepository subjectRepo;
    private final StudentDetailsRepository studentDetailsRepo;

    @Transactional
    public Marks saveMarks(Long enteredById, MarksRequest req) {
        User student = userRepo.findById(req.getStudentId())
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));
        Subject subject = subjectRepo.findById(req.getSubjectId())
                .orElseThrow(() -> new ResourceNotFoundException("Subject not found"));
        User enteredBy = userRepo.findById(enteredById)
                .orElseThrow(() -> new ResourceNotFoundException("Faculty not found"));

        Marks existing = marksRepo.findByStudentIdAndSubjectId(req.getStudentId(), req.getSubjectId())
                .stream()
                .filter(m -> m.getExamType().equals(req.getExamType()))
                .findFirst().orElse(null);

        if (existing != null) {
            existing.setMarksObtained(req.getMarksObtained());
            existing.setTotalMarks(req.getTotalMarks());
            return marksRepo.save(existing);
        }

        Marks marks = Marks.builder()
                .student(student).subject(subject)
                .examType(req.getExamType())
                .marksObtained(req.getMarksObtained())
                .totalMarks(req.getTotalMarks())
                .enteredBy(enteredBy)
                .build();
        return marksRepo.save(marks);
    }

    public List<Marks> getStudentMarks(Long studentId) {
        return marksRepo.findByStudentId(studentId);
    }

    public List<Marks> getSubjectMarks(Long subjectId) {
        return marksRepo.findBySubjectId(subjectId);
    }

    public List<UserResponse> getStudentsForSubject(Long subjectId) {
        Subject subject = subjectRepo.findById(subjectId)
                .orElseThrow(() -> new ResourceNotFoundException("Subject not found"));

        // Get students from same department and semester as the subject
        List<StudentDetails> details = studentDetailsRepo
                .findByDepartmentIdAndSemester(subject.getDepartment().getId(), subject.getSemester());

        return details.stream().map(sd -> {
            UserResponse r = new UserResponse();
            r.setId(sd.getUser().getId());
            r.setName(sd.getUser().getName());
            r.setEmail(sd.getUser().getEmail());
            r.setGeneratedId(sd.getEnrollmentId());
            r.setRollNumber(sd.getRollNumber());
            r.setSection(sd.getSection());
            r.setSemester(sd.getSemester());
            return r;
        }).collect(Collectors.toList());
    }
}
