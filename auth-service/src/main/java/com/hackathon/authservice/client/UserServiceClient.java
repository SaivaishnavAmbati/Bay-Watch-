package com.hackathon.authservice.client;

import com.hackathon.authservice.client.dto.UserCreateFromAuthRequest;
import com.hackathon.authservice.client.dto.UserResponseDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient(name = "USER-SERVICE", path = "/api/users")
public interface UserServiceClient {

    @PostMapping("/from-auth")
    Object createUserFromAuth(@RequestBody UserCreateFromAuthRequest request);

    @GetMapping("/{id}")
    UserResponseDTO getUserById(@PathVariable("id") Long id);
}
