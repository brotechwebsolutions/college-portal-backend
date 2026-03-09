package com.collegeportal.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class AnnouncementRequest {
    @NotBlank
    private String title;
    @NotBlank
    private String content;
    private String type = "GENERAL";   // GENERAL | ACADEMIC | URGENT | EVENT
    private Long departmentId;
    private boolean global;
}
