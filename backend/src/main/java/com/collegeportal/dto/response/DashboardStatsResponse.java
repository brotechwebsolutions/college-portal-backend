package com.collegeportal.dto.response;
import lombok.*;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class DashboardStatsResponse {
    private long totalStudents;
    private long totalFaculty;
    private long totalDepartments;
    private long totalSubjects;
    private long totalHods;
}
