package com.hackathon.userservice.service;


import com.hackathon.userservice.dto.AdminCreateRequest;
import com.hackathon.userservice.exception.BadRequestException;
import com.hackathon.userservice.exception.ResourceNotFoundException;
import com.hackathon.userservice.model.Admin;
import com.hackathon.userservice.model.Role;
import com.hackathon.userservice.model.User;
import com.hackathon.userservice.repository.AdminRepository;
import org.springframework.stereotype.Service;

@Service
public class AdminService {

    private final AdminRepository adminRepository;
    private final UserService userService;

    public AdminService(AdminRepository adminRepository, UserService userService) {
        this.adminRepository = adminRepository;
        this.userService = userService;
    }

    public Admin createAdminProfile(Long userId, AdminCreateRequest req) {
        User user = userService.getUser(userId);
        userService.assertRole(user, Role.ADMIN);

        if (adminRepository.existsById(userId)) {
            throw new BadRequestException("Admin profile already exists for this user");
        }

        Admin a = new Admin();
        a.setUser(user);
        a.setAdminName(req.getAdminName());
        return adminRepository.save(a);
    }

    public Admin getAdmin(Long userId) {
        return adminRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Admin not found for userId " + userId));
    }
}
