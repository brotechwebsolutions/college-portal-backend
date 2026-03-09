package com.collegeportal.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class MapSubjectToProgramRequest {
    @NotNull
    private Long subjectId;
    @NotNull
    private Integer semester;
    private String subjectType = "CORE";  // CORE | LAB | ELECTIVE
}
