package com.collegeportal.controller;
import com.collegeportal.dto.response.ApiResponse;
import com.collegeportal.entity.*;
import com.collegeportal.repository.*;
import com.collegeportal.service.AuthService;
import lombok.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate; import java.util.*; import java.util.stream.Collectors;

@RestController @RequestMapping("/api/library") @RequiredArgsConstructor
public class LibraryController {
    private final BookRepository bookRepo; private final BookIssueRepository issueRepo;
    private final UserRepository userRepo; private final AuthService auth;

    @GetMapping("/books") public ResponseEntity<ApiResponse<List<Map<String,Object>>>> getBooks() {
        return ResponseEntity.ok(ApiResponse.success(bookRepo.findAll().stream().map(this::bookMap).collect(Collectors.toList())));
    }

    @PostMapping("/books")
    @PreAuthorize("hasAnyRole('ADMIN','HOD')")
    public ResponseEntity<ApiResponse<Map<String,Object>>> addBook(@RequestBody Map<String,Object> body) {
        int copies = body.get("totalCopies")!=null ? ((Number)body.get("totalCopies")).intValue() : 1;
        Book b = Book.builder().title((String)body.get("title")).author((String)body.get("author"))
            .isbn((String)body.get("isbn")).category((String)body.get("category"))
            .publisher((String)body.get("publisher"))
            .year(body.get("year")!=null?((Number)body.get("year")).intValue():null)
            .totalCopies(copies).availableCopies(copies).build();
        return ResponseEntity.ok(ApiResponse.success(bookMap(bookRepo.save(b))));
    }

    @PostMapping("/books/{id}/issue") public ResponseEntity<ApiResponse<?>> issue(@PathVariable Long id) {
        Long uid = auth.getCurrentUserId();
        Book b = bookRepo.findById(id).orElseThrow(() -> new RuntimeException("Book not found"));
        if (b.getAvailableCopies()==0) throw new RuntimeException("No copies available");
        if (issueRepo.existsByBookIdAndUserIdAndStatus(id,uid,BookIssue.Status.ISSUED)) throw new RuntimeException("Already issued to you");
        b.setAvailableCopies(b.getAvailableCopies()-1); bookRepo.save(b);
        BookIssue issue = BookIssue.builder().book(b).user(userRepo.findById(uid).orElseThrow())
            .issueDate(LocalDate.now()).dueDate(LocalDate.now().plusDays(14)).build();
        issueRepo.save(issue); return ResponseEntity.ok(ApiResponse.success("Book issued",null));
    }

    @PostMapping("/issues/{id}/return") public ResponseEntity<ApiResponse<?>> returnBook(@PathVariable Long id) {
        BookIssue issue = issueRepo.findById(id).orElseThrow(() -> new RuntimeException("Issue record not found"));
        issue.setStatus(BookIssue.Status.RETURNED); issue.setReturnDate(LocalDate.now());
        issueRepo.save(issue);
        Book b = issue.getBook(); b.setAvailableCopies(b.getAvailableCopies()+1); bookRepo.save(b);
        return ResponseEntity.ok(ApiResponse.success("Book returned",null));
    }

    @GetMapping("/my-issues") public ResponseEntity<ApiResponse<List<Map<String,Object>>>> myIssues() {
        return ResponseEntity.ok(ApiResponse.success(issueRepo.findByUserId(auth.getCurrentUserId()).stream().map(this::issueMap).collect(Collectors.toList())));
    }

    private Map<String,Object> bookMap(Book b) {
        Map<String,Object> m = new HashMap<>();
        m.put("id",b.getId()); m.put("title",b.getTitle()); m.put("author",b.getAuthor());
        m.put("isbn",b.getIsbn()); m.put("category",b.getCategory()); m.put("publisher",b.getPublisher());
        m.put("year",b.getYear()); m.put("totalCopies",b.getTotalCopies()); m.put("availableCopies",b.getAvailableCopies());
        return m;
    }

    private Map<String,Object> issueMap(BookIssue i) {
        Map<String,Object> m = new HashMap<>();
        m.put("id",i.getId()); m.put("bookId",i.getBook().getId());
        // Both naming conventions for compatibility
        m.put("bookTitle",i.getBook().getTitle()); m.put("bookAuthor",i.getBook().getAuthor());
        m.put("bookCategory",i.getBook().getCategory());
        m.put("issuedDate",i.getIssueDate()); m.put("issueDate",i.getIssueDate());
        m.put("dueDate",i.getDueDate());
        // returnedDate for frontend compatibility
        m.put("returnedDate",i.getReturnDate()); m.put("returnDate",i.getReturnDate());
        m.put("status",i.getStatus()); m.put("userName",i.getUser().getName());
        return m;
    }
}
