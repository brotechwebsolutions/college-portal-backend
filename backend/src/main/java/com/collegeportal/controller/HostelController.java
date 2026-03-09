package com.collegeportal.controller;

import com.collegeportal.dto.response.ApiResponse;
import com.collegeportal.entity.*;
import com.collegeportal.repository.*;
import com.collegeportal.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.*;

@RestController @RequestMapping("/api/hostel") @RequiredArgsConstructor
public class HostelController {

    private final HostelRoomRepository roomRepo;
    private final HostelAllocationRepository allocationRepo;
    private final UserRepository userRepo;
    private final AuthService authService;

    /* ── Rooms ── */
    @GetMapping("/rooms")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getRooms() {
        List<HostelRoom> rooms = roomRepo.findAllByOrderByBlockAscRoomNumberAsc();
        List<Map<String, Object>> result = rooms.stream().map(r -> {
            long occupied = allocationRepo.countByRoomIdAndStatus(r.getId(), HostelAllocation.AllocationStatus.ACTIVE);
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", r.getId()); m.put("roomNumber", r.getRoomNumber());
            m.put("block", r.getBlock()); m.put("type", r.getType());
            m.put("capacity", r.getCapacity()); m.put("occupied", occupied);
            m.put("available", r.getCapacity() - occupied);
            m.put("status", r.getStatus()); m.put("floor", r.getFloor());
            m.put("amenities", r.getAmenities()); m.put("monthlyFee", r.getMonthlyFee());
            return m;
        }).toList();
        return ResponseEntity.ok(ApiResponse.success(result));
    }

    @PostMapping("/rooms")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<HostelRoom>> createRoom(@RequestBody Map<String, Object> body) {
        HostelRoom room = HostelRoom.builder()
            .roomNumber(str(body, "roomNumber"))
            .block(str(body, "block"))
            .type(str(body, "type"))
            .capacity(parseInt(body, "capacity", 2))
            .floor(str(body, "floor"))
            .amenities(str(body, "amenities"))
            .monthlyFee(parseDouble(body, "monthlyFee"))
            .build();
        return ResponseEntity.ok(ApiResponse.success(roomRepo.save(room)));
    }

    @PutMapping("/rooms/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<HostelRoom>> updateStatus(
            @PathVariable Long id, @RequestParam String status) {
        HostelRoom room = roomRepo.findById(id).orElseThrow();
        room.setStatus(HostelRoom.RoomStatus.valueOf(status));
        return ResponseEntity.ok(ApiResponse.success(roomRepo.save(room)));
    }

    @DeleteMapping("/rooms/{id}")
    @PreAuthorize("hasAnyRole('ADMIN')")
    public ResponseEntity<ApiResponse<?>> deleteRoom(@PathVariable Long id) {
        roomRepo.deleteById(id);
        return ResponseEntity.ok(ApiResponse.success("Deleted", null));
    }

    /* ── Allocations ── */
    @GetMapping("/allocations")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<List<HostelAllocation>>> getAllAllocations() {
        return ResponseEntity.ok(ApiResponse.success(allocationRepo.findAllByOrderByCreatedAtDesc()));
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<ApiResponse<HostelAllocation>> getMyAllocation() {
        Long sid = authService.getCurrentUserId();
        return ResponseEntity.ok(ApiResponse.success(
            allocationRepo.findByStudentIdAndStatus(sid, HostelAllocation.AllocationStatus.ACTIVE).orElse(null)));
    }

    @PostMapping("/allocate")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<HostelAllocation>> allocate(@RequestBody Map<String, Object> body) {
        Long studentId = ((Number) body.get("studentId")).longValue();
        Long roomId    = ((Number) body.get("roomId")).longValue();
        User student = userRepo.findById(studentId).orElseThrow();
        HostelRoom room = roomRepo.findById(roomId).orElseThrow();

        long occupied = allocationRepo.countByRoomIdAndStatus(roomId, HostelAllocation.AllocationStatus.ACTIVE);
        if (occupied >= room.getCapacity())
            return ResponseEntity.badRequest().body(ApiResponse.<HostelAllocation>builder()
                .success(false).message("Room is full").build());

        // Vacate existing allocation if any
        allocationRepo.findByStudentIdAndStatus(studentId, HostelAllocation.AllocationStatus.ACTIVE)
            .ifPresent(a -> { a.setStatus(HostelAllocation.AllocationStatus.VACATED); allocationRepo.save(a); });

        HostelAllocation alloc = HostelAllocation.builder()
            .student(student).room(room)
            .allocatedFrom(LocalDate.now())
            .allocatedTo(body.get("allocatedTo") != null ? LocalDate.parse(str(body, "allocatedTo")) : null)
            .remarks(str(body, "remarks"))
            .build();

        // Update room status
        long newOccupied = occupied + 1;
        if (newOccupied >= room.getCapacity()) { room.setStatus(HostelRoom.RoomStatus.FULL); roomRepo.save(room); }

        return ResponseEntity.ok(ApiResponse.success(allocationRepo.save(alloc)));
    }

    @PostMapping("/allocations/{id}/vacate")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<HostelAllocation>> vacate(@PathVariable Long id) {
        HostelAllocation a = allocationRepo.findById(id).orElseThrow();
        a.setStatus(HostelAllocation.AllocationStatus.VACATED);
        HostelRoom room = a.getRoom();
        room.setStatus(HostelRoom.RoomStatus.AVAILABLE);
        roomRepo.save(room);
        return ResponseEntity.ok(ApiResponse.success(allocationRepo.save(a)));
    }

    @GetMapping("/rooms/{roomId}/occupants")
    public ResponseEntity<ApiResponse<List<HostelAllocation>>> getRoomOccupants(@PathVariable Long roomId) {
        return ResponseEntity.ok(ApiResponse.success(
            allocationRepo.findByRoomIdAndStatus(roomId, HostelAllocation.AllocationStatus.ACTIVE)));
    }

    private String str(Map<String, Object> m, String k) {
        return m.get(k) != null ? m.get(k).toString().trim() : null;
    }

    /** Safely parses capacity/floor/other integer fields.
     *  Handles both JSON Number (sent by well-behaved clients) and String
     *  (sent when the frontend passes e.target.value directly) without
     *  throwing java.lang.String cannot be cast to java.lang.Number. */
    private int parseInt(Map<String, Object> m, String k, int defaultVal) {
        Object v = m.get(k);
        if (v == null) return defaultVal;
        if (v instanceof Number) return ((Number) v).intValue();
        try { return Integer.parseInt(v.toString().trim()); }
        catch (NumberFormatException e) { return defaultVal; }
    }

    /** Safely parses monthlyFee and other double fields. Returns null when absent or blank. */
    private Double parseDouble(Map<String, Object> m, String k) {
        Object v = m.get(k);
        if (v == null) return null;
        String s = v.toString().trim();
        if (s.isEmpty()) return null;
        if (v instanceof Number) return ((Number) v).doubleValue();
        try { return Double.parseDouble(s); }
        catch (NumberFormatException e) { return null; }
    }
}
