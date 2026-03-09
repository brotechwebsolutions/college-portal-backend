package com.collegeportal.repository;
import com.collegeportal.entity.HostelRoom;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
@Repository
public interface HostelRoomRepository extends JpaRepository<HostelRoom, Long> {
    List<HostelRoom> findByBlockOrderByRoomNumberAsc(String block);
    List<HostelRoom> findByStatusOrderByRoomNumberAsc(HostelRoom.RoomStatus status);
    List<HostelRoom> findAllByOrderByBlockAscRoomNumberAsc();
}
