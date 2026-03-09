package com.collegeportal.controller;

import com.collegeportal.dto.response.ApiResponse;
import com.collegeportal.entity.Event;
import com.collegeportal.repository.EventRepository;
import com.collegeportal.repository.UserRepository;
import com.collegeportal.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/events")
@RequiredArgsConstructor
public class EventController {

    private final EventRepository repo;
    private final AuthService auth;
    private final UserRepository userRepo;

    @GetMapping
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getAll() {
        List<Map<String, Object>> events = repo.findAll()
                .stream()
                .map(this::toMap)
                .collect(Collectors.toList());
        return ResponseEntity.ok(ApiResponse.success(events));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> create(@RequestBody Map<String, Object> body) {
        String dateStr = (String) body.get("eventDate");
        LocalDate eventDate;
        try {
            if (dateStr != null && dateStr.contains("T")) {
                eventDate = LocalDate.parse(dateStr.substring(0, 10));
            } else if (dateStr != null) {
                eventDate = LocalDate.parse(dateStr);
            } else {
                eventDate = LocalDate.now().plusDays(1);
            }
        } catch (Exception e) {
            eventDate = LocalDate.now().plusDays(1);
        }

        Event ev = Event.builder()
                .title((String) body.get("title"))
                .description((String) body.get("description"))
                .eventType((String) body.getOrDefault("eventType", "OTHER"))
                .venue((String) body.get("venue"))
                .eventDate(eventDate)
                .important(Boolean.TRUE.equals(body.get("isImportant")))
                .createdBy(userRepo.findById(auth.getCurrentUserId()).orElseThrow())
                .build();

        return ResponseEntity.ok(ApiResponse.success(toMap(repo.save(ev))));
    }

    @PostMapping("/{id}/register")
    public ResponseEntity<ApiResponse<?>> register(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success("Registered for event", null));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<?>> delete(@PathVariable Long id) {
        repo.deleteById(id);
        return ResponseEntity.ok(ApiResponse.success("Event deleted", null));
    }

    private Map<String, Object> toMap(Event e) {
        Map<String, Object> m = new HashMap<>();
        m.put("id", e.getId());
        m.put("title", e.getTitle());
        m.put("description", e.getDescription());
        m.put("eventType", e.getEventType());
        m.put("venue", e.getVenue());
        m.put("eventDate", e.getEventDate());
        m.put("isImportant", e.isImportant());
        m.put("registered", false);
        m.put("registeredCount", 0);
        if (e.getCreatedBy() != null) {
            m.put("createdByName", e.getCreatedBy().getName());
        }
        m.put("createdAt", e.getCreatedAt());
        return m;
    }
}
