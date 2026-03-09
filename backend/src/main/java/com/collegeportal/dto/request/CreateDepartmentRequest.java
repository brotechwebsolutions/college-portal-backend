package com.collegeportal.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class CreateDepartmentRequest {
    @NotBlank
    private String name;
    private String code;
    private String description;
    private Long hodId;
}
