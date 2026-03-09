package com.collegeportal.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class AttendanceMarkRequest {
    @NotNull
    private Long sessionId;
    @NotBlank
    private String token;
    private Double latitude;
    private Double longitude;
}
