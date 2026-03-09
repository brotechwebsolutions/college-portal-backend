package com.collegeportal.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class AssignFacultyToProgramSubjectRequest {
    @NotNull
    private Long facultyId;
    @NotNull
    private Long programSubjectId;
    private String section = "A";
}
