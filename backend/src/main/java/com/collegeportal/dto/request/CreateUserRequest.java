package com.collegeportal.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class CreateUserRequest {
    @Email @NotBlank
    private String email;
    @NotBlank
    private String name;
    private String phone;
    private Long departmentId;
    private Long programId;
    private String role;
    // Faculty
    private String designation;
    private String qualification;
    private String employeeId;
    private String sectionFaculty;
    // Student
    private Integer semester;
    private String section;
    private String rollNumber;
    private String batch;
}
