package com.collegeportal.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CreateProgramRequest {
    @NotBlank
    private String name;
    @NotBlank
    private String code;
    private String description;
    @NotNull
    private Integer totalSemesters;
    private String duration;
    private Long departmentId;
}
