package com.collegeportal.dto.response;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class UserResponse {
    private Long id;
    private String email;
    private String name;
    private String phone;
    private String address;
    private String role;
    @com.fasterxml.jackson.annotation.JsonProperty("firstLogin")
    private boolean isFirstLogin;
    @com.fasterxml.jackson.annotation.JsonProperty("active")
    private boolean isActive;
    private String tempPassword;
    private String generatedId;
    private String departmentName;
    private Long departmentId;
    private String designation;
    private String qualification;
    private Integer semester;
    private String section;
    private String rollNumber;
    private String batch;
    private Long programId;
    private String programName;
    private int subjectCount;
    private LocalDateTime createdAt;
    private String profilePicture;
    private boolean hasProfilePicture;
}
