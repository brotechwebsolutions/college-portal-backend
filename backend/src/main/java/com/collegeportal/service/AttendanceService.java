package com.collegeportal.service;

import com.collegeportal.dto.request.AttendanceMarkRequest;
import com.collegeportal.dto.response.AttendanceSessionResponse;
import com.collegeportal.dto.response.AttendanceStatsResponse;
import com.collegeportal.entity.*;
import com.collegeportal.exception.BadRequestException;
import com.collegeportal.exception.ResourceNotFoundException;
import com.collegeportal.repository.*;
import com.collegeportal.entity.Timetable;
import com.collegeportal.util.LocationUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AttendanceService {

    private final AttendanceSessionRepository sessionRepo;
    private final AttendanceRepository attendanceRepo;
    private final SubjectRepository subjectRepo;
    private final UserRepository userRepo;
    private final StudentDetailsRepository studentDetailsRepo;
    private final FacultySubjectRepository facultySubjectRepo;
    private final TimetableRepository timetableRepo;
    private final LocationUtil locationUtil;

    @Value("${app.college.latitude}")
    private double collegeLat;

    @Value("${app.college.longitude}")
    private double collegeLon;

    @Value("${app.college.radius}")
    private double allowedRadius;

    @Transactional
    public AttendanceSessionResponse startSession(Long facultyId, Long subjectId, String section) {
        return startSession(facultyId, subjectId, section, null, null);
    }

    public AttendanceSessionResponse startSession(Long facultyId, Long subjectId, String section,
            String slotStartTime, String slotEndTime) {
        Subject subject = subjectRepo.findById(subjectId)
                .orElseThrow(() -> new ResourceNotFoundException("Subject not found"));
        User faculty = userRepo.findById(facultyId)
                .orElseThrow(() -> new ResourceNotFoundException("Faculty not found"));

        // Expire any existing active sessions for this faculty
        sessionRepo.findByFacultyIdOrderByStartTimeDesc(facultyId).stream()
                .filter(s -> s.getStatus() == AttendanceSession.Status.ACTIVE)
                .forEach(s -> { s.setStatus(AttendanceSession.Status.EXPIRED); sessionRepo.save(s); });

        String token = UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase();
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime expiry = now.plusMinutes(5);

        AttendanceSession session = AttendanceSession.builder()
                .subject(subject)
                .faculty(faculty)
                .section(section)
                .qrToken(token)
                .startTime(now)
                .expiryTime(expiry)
                .slotStartTime(slotStartTime)
                .slotEndTime(slotEndTime)
                .status(AttendanceSession.Status.ACTIVE)
                .build();
        session = sessionRepo.save(session);

        AttendanceSessionResponse res = new AttendanceSessionResponse();
        res.setSessionId(session.getId());
        res.setToken(token);
        res.setExpiryTime(expiry);
        res.setExpiresIn(300L);
        res.setSubjectName(subject.getName());
        res.setSubjectCode(subject.getCode());
        res.setSection(section);
        return res;
    }

    @Transactional
    public String markAttendance(Long studentId, AttendanceMarkRequest req) {
        AttendanceSession session = sessionRepo.findById(req.getSessionId())
                .orElseThrow(() -> new ResourceNotFoundException("Session not found"));

        if (session.getStatus() != AttendanceSession.Status.ACTIVE) {
            throw new BadRequestException("Session is no longer active");
        }
        if (LocalDateTime.now().isAfter(session.getExpiryTime())) {
            session.setStatus(AttendanceSession.Status.EXPIRED);
            sessionRepo.save(session);
            throw new BadRequestException("QR code has expired");
        }
        if (!session.getQrToken().equals(req.getToken())) {
            throw new BadRequestException("Invalid QR token");
        }
        if (attendanceRepo.existsByStudentIdAndSessionId(studentId, session.getId())) {
            throw new BadRequestException("Attendance already marked");
        }

        // Location check (optional — skip if no coordinates provided)
        if (req.getLatitude() != null && req.getLongitude() != null) {
            boolean inCampus = locationUtil.isWithinRadius(
                    req.getLatitude(), req.getLongitude(), collegeLat, collegeLon, allowedRadius);
            if (!inCampus) {
                throw new BadRequestException("You are outside campus. Attendance not allowed.");
            }
        }

        User student = userRepo.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));

        Attendance attendance = Attendance.builder()
                .student(student)
                .subject(session.getSubject())
                .session(session)
                .date(LocalDate.now())
                .status(Attendance.Status.PRESENT)
                .latitude(req.getLatitude())
                .longitude(req.getLongitude())
                .timestamp(LocalDateTime.now())
                .build();
        attendanceRepo.save(attendance);
        return "Attendance marked successfully";
    }

    public List<AttendanceStatsResponse> getStudentStats(Long studentId) {
        StudentDetails details = studentDetailsRepo.findByUserId(studentId).orElse(null);
        // If no StudentDetails exist, return empty stats instead of NPE
        if (details == null || details.getDepartment() == null) {
            return Collections.emptyList();
        }

        List<Subject> subjects = subjectRepo.findByDepartmentIdAndSemester(
                details.getDepartment().getId(), details.getSemester());

        return subjects.stream().map(subject -> {
            long total = attendanceRepo.countTotalByStudentAndSubject(studentId, subject.getId());
            long present = attendanceRepo.countPresentByStudentAndSubject(studentId, subject.getId());
            double pct = total == 0 ? 0 : (present * 100.0 / total);
            return new AttendanceStatsResponse(subject.getId(), subject.getName(), subject.getCode(), total, present, pct);
        }).collect(Collectors.toList());
    }

    @Transactional
    public void closeSession(Long sessionId, Long facultyId) {
        AttendanceSession session = sessionRepo.findById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Session not found"));
        if (!session.getFaculty().getId().equals(facultyId)) {
            throw new BadRequestException("Not authorized to close this session");
        }
        session.setStatus(AttendanceSession.Status.CLOSED);
        sessionRepo.save(session);
    }

    public List<Attendance> getSessionAttendance(Long sessionId) {
        return attendanceRepo.findBySessionId(sessionId);
    }

    public List<AttendanceSession> getFacultySessions(Long facultyId) {
        return sessionRepo.findByFacultyIdOrderByStartTimeDesc(facultyId);
    }

    public List<AttendanceSession> getSubjectSessions(Long subjectId) {
        return sessionRepo.findBySubjectIdOrderByStartTimeDesc(subjectId);
    }

    /** Student's attendance for a specific subject in a date range */
    public List<Attendance> getStudentAttendanceInRange(Long studentId, Long subjectId,
            LocalDate from, LocalDate to) {
        return attendanceRepo.findByStudentIdAndSubjectIdAndDateBetweenOrderByDateAsc(studentId, subjectId, from, to);
    }

    /** Student's attendance across all subjects in a date range */
    public List<Attendance> getStudentAllAttendanceInRange(Long studentId,
            LocalDate from, LocalDate to) {
        return attendanceRepo.findByStudentIdAndDateBetweenOrderByDateAsc(studentId, from, to);
    }

    /**
     * Manual attendance: faculty provides a full roster with present/absent for each student.
     * Creates a closed session and records attendance for all students in one go.
     */
    @Transactional
    public AttendanceSessionResponse markManualAttendance(Long facultyId, Long subjectId,
            String section, List<ManualAttendanceEntry> entries) {
        Subject subject = subjectRepo.findById(subjectId)
                .orElseThrow(() -> new ResourceNotFoundException("Subject not found"));
        User faculty = userRepo.findById(facultyId)
                .orElseThrow(() -> new ResourceNotFoundException("Faculty not found"));

        String token = UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase();
        LocalDateTime now = LocalDateTime.now();

        AttendanceSession session = AttendanceSession.builder()
                .subject(subject).faculty(faculty).section(section)
                .qrToken(token).startTime(now).expiryTime(now)
                .status(AttendanceSession.Status.CLOSED)
                .build();
        session = sessionRepo.save(session);

        final AttendanceSession savedSession = session;
        for (ManualAttendanceEntry entry : entries) {
            try {
                User student = userRepo.findById(entry.getStudentId())
                        .orElse(null);
                if (student == null) continue;
                if (attendanceRepo.existsByStudentIdAndSessionId(entry.getStudentId(), savedSession.getId())) continue;

                Attendance.Status status = "PRESENT".equalsIgnoreCase(entry.getStatus())
                        ? Attendance.Status.PRESENT
                        : "LATE".equalsIgnoreCase(entry.getStatus())
                            ? Attendance.Status.LATE
                            : Attendance.Status.ABSENT;

                attendanceRepo.save(Attendance.builder()
                        .student(student).subject(subject)
                        .session(savedSession).date(LocalDate.now())
                        .status(status).timestamp(now)
                        .build());
            } catch (Exception ignored) {}
        }

        AttendanceSessionResponse res = new AttendanceSessionResponse();
        res.setSessionId(savedSession.getId());
        res.setToken(token);
        res.setExpiryTime(now);
        res.setExpiresIn(0L);
        res.setSubjectName(subject.getName());
        res.setSubjectCode(subject.getCode());
        res.setSection(section);
        return res;
    }


    /**
     * Daily slot-wise attendance for a student on a specific date.
     * Cross-references AttendanceSessions with the student's Attendance records.
     * Returns one slot per session held on that date, with PRESENT/ABSENT status.
     */
    public Map<String, Object> getStudentDailyAttendance(Long studentId, LocalDate date) {
        // 1. Get all sessions on this date (using LocalDateTime range for safe JPQL)
        LocalDateTime dayStart = date.atStartOfDay();
        LocalDateTime dayEnd   = date.plusDays(1).atStartOfDay();
        List<AttendanceSession> sessions = sessionRepo.findByDate(dayStart, dayEnd);

        // 2. Get student details for section/semester filtering
        StudentDetails details = studentDetailsRepo.findByUserId(studentId).orElse(null);

        // 3. Get all timetable entries to resolve slot order and timing
        List<Timetable> timetableEntries = timetableRepo.findAll();

        // 4. Get student's attendance records for this date (what they marked as present)
        List<Attendance> studentAttendance = attendanceRepo.findByStudentIdAndDateOrderByTimestampAsc(studentId, date);
        Set<Long> presentSessionIds = studentAttendance.stream()
                .filter(a -> a.getStatus() == Attendance.Status.PRESENT || a.getStatus() == Attendance.Status.LATE)
                .map(a -> a.getSession() != null ? a.getSession().getId() : -1L)
                .collect(Collectors.toSet());
        Set<Long> presentSubjectIds = studentAttendance.stream()
                .filter(a -> a.getStatus() == Attendance.Status.PRESENT)
                .map(a -> a.getSubject().getId())
                .collect(Collectors.toSet());

        // 5. Build slot list — one per session, sorted by session start time
        List<Map<String, Object>> slots = new ArrayList<>();
        int slotNum = 1;
        for (AttendanceSession session : sessions) {
            // Skip sessions for different sections if student section is known
            if (details != null && details.getSection() != null && session.getSection() != null
                    && !session.getSection().equalsIgnoreCase(details.getSection())
                    && !session.getSection().isEmpty()) {
                continue;
            }

            // Determine start/end time: prefer stored slot times, else use timetable match, else session time
            String slotStart = session.getSlotStartTime();
            String slotEnd   = session.getSlotEndTime();

            if ((slotStart == null || slotStart.isEmpty()) && session.getStartTime() != null) {
                slotStart = String.format("%02d:%02d", session.getStartTime().getHour(), session.getStartTime().getMinute());
            }
            // Try to find matching timetable entry for end time
            if (slotEnd == null || slotEnd.isEmpty()) {
                final String subjectName = session.getSubject().getName();
                final String finalSlotStart = slotStart;
                slotEnd = timetableEntries.stream()
                        .filter(t -> t.getSubjectName() != null &&
                                t.getSubjectName().equalsIgnoreCase(subjectName) &&
                                t.getStartTime() != null &&
                                (finalSlotStart == null || t.getStartTime().replace(":00","").equals((finalSlotStart != null ? finalSlotStart.replace(":00","") : ""))))
                        .map(Timetable::getEndTime)
                        .findFirst()
                        .orElse(null);
                // Fallback: expiry time
                if (slotEnd == null && session.getExpiryTime() != null) {
                    slotEnd = String.format("%02d:%02d", session.getExpiryTime().getHour(), session.getExpiryTime().getMinute());
                }
            }

            // Determine attendance status
            boolean attended = presentSessionIds.contains(session.getId());
            // Also check by subject on same date (for manual attendance with no session link)
            if (!attended) {
                attended = studentAttendance.stream()
                        .anyMatch(a -> a.getSubject().getId().equals(session.getSubject().getId()));
            }
            String status = attended ? "PRESENT" : "ABSENT";

            Map<String, Object> slot = new LinkedHashMap<>();
            slot.put("slotNumber", slotNum++);
            slot.put("sessionId", session.getId());
            slot.put("subjectId", session.getSubject().getId());
            slot.put("subjectName", session.getSubject().getName());
            slot.put("subjectCode", session.getSubject().getCode());
            slot.put("section", session.getSection());
            slot.put("slotStartTime", slotStart);
            slot.put("slotEndTime", slotEnd);
            slot.put("status", status);
            slot.put("sessionType", session.getStatus().name()); // ACTIVE, CLOSED, EXPIRED
            slots.add(slot);
        }

        int totalSlots  = slots.size();
        int presentCount = (int) slots.stream().filter(s -> "PRESENT".equals(s.get("status"))).count();
        int absentCount  = totalSlots - presentCount;

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("date", date.toString());
        result.put("dayOfWeek", date.getDayOfWeek().toString());
        result.put("slots", slots);
        result.put("totalSlots", totalSlots);
        result.put("presentCount", presentCount);
        result.put("absentCount", absentCount);
        result.put("percentage", totalSlots == 0 ? 0.0 : Math.round(presentCount * 100.0 / totalSlots * 10) / 10.0);
        return result;
    }

    /**
     * Returns a map of date → {present, absent, total} for every day in a date range.
     * Used to colour-code the calendar.
     */
    public List<Map<String, Object>> getStudentMonthlyCalendar(Long studentId, LocalDate from, LocalDate to) {
        List<LocalDate> activeDates = attendanceRepo.findDistinctDatesByStudentIdAndDateBetween(studentId, from, to);
        List<Map<String, Object>> calendar = new ArrayList<>();

        for (LocalDate d : activeDates) {
            LocalDateTime dStart = d.atStartOfDay();
            LocalDateTime dEnd   = d.plusDays(1).atStartOfDay();
            List<AttendanceSession> sessions = sessionRepo.findByDate(dStart, dEnd);
            List<Attendance> records = attendanceRepo.findByStudentIdAndDateOrderByTimestampAsc(studentId, d);
            int total   = sessions.size();
            int present = (int) records.stream().filter(a -> a.getStatus() == Attendance.Status.PRESENT).count();
            Map<String, Object> entry = new LinkedHashMap<>();
            entry.put("date", d.toString());
            entry.put("totalSlots", total);
            entry.put("presentCount", present);
            entry.put("absentCount", Math.max(0, total - present));
            entry.put("hasData", total > 0 || !records.isEmpty());
            calendar.add(entry);
        }
        return calendar;
    }

    /** DTO for manual attendance entry */
    @lombok.Data
    @lombok.AllArgsConstructor
    @lombok.NoArgsConstructor
    public static class ManualAttendanceEntry {
        private Long studentId;
        private String status; // PRESENT | ABSENT | LATE
    }
}
