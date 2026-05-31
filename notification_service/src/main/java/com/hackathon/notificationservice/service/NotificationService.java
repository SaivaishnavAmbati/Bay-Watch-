package com.hackathon.notificationservice.service;


import com.hackathon.notificationservice.dto.NotificationRequest;

public interface NotificationService{
    public void sendEmail(NotificationRequest request);
}