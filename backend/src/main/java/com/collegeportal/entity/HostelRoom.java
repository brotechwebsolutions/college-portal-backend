package com.collegeportal.entity;

import jakarta.persistence.*;
import lombok.*;
import java.util.List;

@Entity @Table(name = "hostel_rooms")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class HostelRoom {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String roomNumber;          // "A-101"

    @Column(nullable = false)
    private String block;               // "A", "B", "C"

    @Column(nullable = false)
    private String type;                // "SINGLE","DOUBLE","TRIPLE"

    @Column(nullable = false)
    private int capacity;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private RoomStatus status = RoomStatus.AVAILABLE;

    private String floor;
    private String amenities;           // comma-separated: "AC,WiFi,Attached Bath"

    @Column(name = "monthly_fee")
    private Double monthlyFee;

    public enum RoomStatus { AVAILABLE, FULL, MAINTENANCE }
}
