package com.collegeportal.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class MarksRequest {
    @NotNull private Long studentId;
    @NotNull private Long subjectId;
    @NotNull private String examType;
    @NotNull private Double marksObtained;
    @NotNull private Double totalMarks;
}
