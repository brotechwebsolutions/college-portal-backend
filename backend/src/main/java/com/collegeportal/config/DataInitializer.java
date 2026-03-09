package com.collegeportal.config;

import com.collegeportal.entity.User;
import com.collegeportal.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        if (!userRepository.existsByEmail("admin@college.edu")) {
            User admin = User.builder()
                    .email("admin@college.edu")
                    .password(passwordEncoder.encode("Admin@123"))
                    .name("System Administrator")
                    .role(User.Role.ADMIN)
                    .isFirstLogin(false)
                    .isActive(true)
                    .build();
            userRepository.save(admin);
            log.info("✅ Default admin created: admin@college.edu / Admin@123");
        }
    }
}
