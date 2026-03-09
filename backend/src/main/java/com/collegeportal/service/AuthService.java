package com.collegeportal.service;

import com.collegeportal.dto.request.ChangePasswordRequest;
import com.collegeportal.dto.request.LoginRequest;
import com.collegeportal.dto.response.AuthResponse;
import com.collegeportal.entity.User;
import com.collegeportal.exception.BadRequestException;
import com.collegeportal.exception.ResourceNotFoundException;
import com.collegeportal.repository.UserRepository;
import com.collegeportal.security.JwtUtil;
import com.collegeportal.security.UserDetailsImpl;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final AuthenticationManager authManager;
    private final JwtUtil jwtUtil;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthResponse login(LoginRequest req) {
        User user = userRepository.findByEmail(req.getEmail())
                .orElseThrow(() -> new BadCredentialsException("Invalid credentials"));

        if (!user.getRole().name().equalsIgnoreCase(req.getRole())) {
            throw new BadCredentialsException("Role mismatch");
        }

        if (!user.isActive()) {
            throw new BadRequestException("Account is inactive. Contact admin.");
        }

        Authentication auth = authManager.authenticate(
                new UsernamePasswordAuthenticationToken(req.getEmail(), req.getPassword()));

        SecurityContextHolder.getContext().setAuthentication(auth);
        String token = jwtUtil.generateToken(auth);
        UserDetailsImpl details = (UserDetailsImpl) auth.getPrincipal();

        return AuthResponse.builder()
                .token(token)
                .type("Bearer")
                .id(details.getId())
                .email(details.getEmail())
                .name(user.getName())
                .role(details.getRole().name())
                .isFirstLogin(details.isFirstLogin())
                .build();
    }

    public void changePassword(Long userId, ChangePasswordRequest req) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (!passwordEncoder.matches(req.getCurrentPassword(), user.getPassword())) {
            throw new BadRequestException("Current password is incorrect");
        }

        user.setPassword(passwordEncoder.encode(req.getNewPassword()));
        user.setFirstLogin(false);
        userRepository.save(user);
    }

    public Long getCurrentUserId() {
        UserDetailsImpl details = (UserDetailsImpl) SecurityContextHolder.getContext()
                .getAuthentication().getPrincipal();
        return details.getId();
    }

    public UserDetailsImpl getCurrentUser() {
        return (UserDetailsImpl) SecurityContextHolder.getContext()
                .getAuthentication().getPrincipal();
    }
}
