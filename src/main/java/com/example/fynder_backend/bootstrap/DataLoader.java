package com.example.fynder_backend.bootstrap;

import com.example.fynder_backend.model.User;
import com.example.fynder_backend.model.UserRole;
import com.example.fynder_backend.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DataLoader implements CommandLineRunner {

    private final UserRepository userRepo;
    private final PasswordEncoder passwordEncoder;

    public DataLoader(UserRepository userRepo, PasswordEncoder passwordEncoder) {
        this.userRepo = userRepo;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) throws Exception {
        String superEmail = "victor@gmail.com";
        if (userRepo.findByEmail(superEmail).isEmpty()) {
            User superadmin = new User();
            superadmin.setEmail(superEmail);
            // Provided password: 123qw_12H@#c
            superadmin.setPassword(passwordEncoder.encode("123qw_12Q@#f"));
            superadmin.setRole(UserRole.SUPERADMIN);
            userRepo.save(superadmin);
            System.out.println("Created superadmin user: " + superEmail);
        } else {
            System.out.println("Superadmin already exists.");
        }
    }
}
