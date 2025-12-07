package com.example.fynder_backend.controller;

import com.example.fynder_backend.model.User;
import com.example.fynder_backend.model.UserRole;
import com.example.fynder_backend.payload.CreateUserRequest;
import com.example.fynder_backend.payload.UserResponse;
import com.example.fynder_backend.service.AdminUserService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/admin/users")
public class AdminUserController {
    private final AdminUserService adminUserService;

    public AdminUserController(AdminUserService adminUserService) {
        this.adminUserService = adminUserService;
    }

    // create a user (only SUPERADMIN)
    @PreAuthorize("hasRole('SUPERADMIN')")
    @PostMapping
    public ResponseEntity<?> createUser(@RequestBody CreateUserRequest req) {
        try {
            UserRole role = UserRole.valueOf(req.getRole());
            User u = adminUserService.createUser(req.getEmail(), req.getPassword(), role);
            return ResponseEntity.ok(new UserResponse(u.getId(), u.getEmail(), u.getRole().name(), u.isActive()));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", "Failed to create user"));
        }
    }

    // list all users (only SUPERADMIN)
    @PreAuthorize("hasRole('SUPERADMIN')")
    @GetMapping
    public ResponseEntity<?> listUsers() {
        List<User> users = adminUserService.getAllUsers();
        List<UserResponse> resp = users.stream()
                .filter(u -> u.getRole() != UserRole.SUPERADMIN) // exclude SUPERADMINs
                .map(u -> new UserResponse(u.getId(), u.getEmail(), u.getRole().name(), u.isActive()))
                .collect(Collectors.toList());
        return ResponseEntity.ok(resp);
    }


    // delete user (only SUPERADMIN)
    @PreAuthorize("hasRole('SUPERADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteUser(@PathVariable Long id) {
        try {
            adminUserService.deleteUser(id);
            return ResponseEntity.ok(Map.of("message", "User deleted"));
        } catch (Exception e) {
            return ResponseEntity.status(404).body(Map.of("error", "User not found"));
        }
    }

    // deactivate user
    @PreAuthorize("hasRole('SUPERADMIN')")
    @PostMapping("/{id}/deactivate")
    public ResponseEntity<?> deactivate(@PathVariable Long id) {
        try {
            User u = adminUserService.setActive(id, false);
            return ResponseEntity.ok(new UserResponse(u.getId(), u.getEmail(), u.getRole().name(), u.isActive()));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(404).body(Map.of("error", e.getMessage()));
        }
    }

    // activate user
    @PreAuthorize("hasRole('SUPERADMIN')")
    @PostMapping("/{id}/activate")
    public ResponseEntity<?> activate(@PathVariable Long id) {
        try {
            User u = adminUserService.setActive(id, true);
            return ResponseEntity.ok(new UserResponse(u.getId(), u.getEmail(), u.getRole().name(), u.isActive()));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(404).body(Map.of("error", e.getMessage()));
        }
    }
}
