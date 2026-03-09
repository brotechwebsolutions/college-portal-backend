package com.collegeportal.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CreateSubjectRequest {
    @NotBlank
    private String name;
    @NotBlank
    private String code;
    private int semester;
    private int credits;
    @NotNull
    private Long departmentId;
}
