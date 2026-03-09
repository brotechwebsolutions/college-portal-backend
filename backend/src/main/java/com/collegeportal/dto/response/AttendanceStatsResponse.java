package com.collegeportal.dto.response;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class AttendanceStatsResponse {
    private Long subjectId;
    private String subjectName;
    private String subjectCode;
    private long totalClasses;
    private long presentCount;
    private double percentage;
}
