package com.collegeportal.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "timetable")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Timetable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "day_of_week", nullable = false)
    private String dayOfWeek;

    @Column(name = "start_time", nullable = false)
    private String startTime;

    @Column(name = "end_time", nullable = false)
    private String endTime;

    @Column(name = "subject_name", nullable = false)
    private String subjectName;

    @Column(name = "room")
    private String room;

    @Column(name = "faculty_name")
    private String facultyName;

    @Column(name = "department_id")
    private Long departmentId;

    @Column(name = "semester")
    private Integer semester;

    @Column(name = "section")
    private String section;

    /** Optional: links this timetable entry to a Subject entity for direct attendance launch */
    @Column(name = "subject_id")
    private Long subjectId;

    @Column(name = "faculty_id")
    private Long facultyId;
}
