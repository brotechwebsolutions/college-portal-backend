package com.collegeportal.service;

import com.collegeportal.dto.request.CreateUserRequest;
import com.collegeportal.entity.User;
import com.opencsv.CSVReader;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import java.io.InputStreamReader;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class BulkUploadService {

    private final UserService userService;

    public Map<String, Object> bulkUpload(MultipartFile file, User.Role role) {
        int success = 0, failed = 0;
        List<String> errors = new ArrayList<>();

        try (CSVReader reader = new CSVReader(new InputStreamReader(file.getInputStream()))) {
            String[] header = reader.readNext(); // skip header
            String[] row;
            int lineNum = 1;

            while ((row = reader.readNext()) != null) {
                lineNum++;
                try {
                    CreateUserRequest req = parseRow(row, role);
                    userService.createUser(req, role);
                    success++;
                } catch (Exception e) {
                    failed++;
                    errors.add("Line " + lineNum + ": " + e.getMessage());
                    log.warn("Bulk upload error line {}: {}", lineNum, e.getMessage());
                }
            }
        } catch (Exception e) {
            log.error("Bulk upload failed", e);
            errors.add("File parsing error: " + e.getMessage());
        }

        Map<String, Object> result = new HashMap<>();
        result.put("success", success);
        result.put("failed", failed);
        result.put("errors", errors);
        return result;
    }

    private CreateUserRequest parseRow(String[] row, User.Role role) {
        // CSV format: name, email, phone, departmentId, [semester, section, rollNumber, batch] or [designation, qualification, employeeId]
        CreateUserRequest req = new CreateUserRequest();
        req.setName(row[0].trim());
        req.setEmail(row[1].trim());
        req.setPhone(row.length > 2 ? row[2].trim() : null);
        if (row.length > 3 && !row[3].trim().isEmpty()) {
            try { req.setDepartmentId(Long.parseLong(row[3].trim())); } catch (Exception ignored) {}
        }
        if (role == User.Role.STUDENT) {
            if (row.length > 4) try { req.setSemester(Integer.parseInt(row[4].trim())); } catch (Exception ignored) {}
            if (row.length > 5) req.setSection(row[5].trim());
            if (row.length > 6) req.setRollNumber(row[6].trim());
            if (row.length > 7) req.setBatch(row[7].trim());
        } else {
            if (row.length > 4) req.setDesignation(row[4].trim());
            if (row.length > 5) req.setQualification(row[5].trim());
        }
        return req;
    }
}
