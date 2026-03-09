package com.collegeportal.dto.response;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class AttendanceSessionResponse {
    private Long sessionId;
    private String token;
    private Long expiresIn;
    private LocalDateTime expiryTime;
    private String subjectName;
    private String subjectCode;
    private String section;
}
