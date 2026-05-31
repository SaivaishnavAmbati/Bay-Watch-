package com.hackathon.notification_service.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Service
@Slf4j
public class SmsNotificationService {

    public void sendSms(String phoneNumber, String message) {
        log.info("Sending SMS via Twilio to {}: {}", phoneNumber, message);
        // Stub implementation for Twilio to avoid dependency injection errors during demo
        try {
            // Twilio.init(ACCOUNT_SID, AUTH_TOKEN);
            // Message.creator(new PhoneNumber(phoneNumber), new PhoneNumber(FROM_NUMBER), message).create();
            log.info("SMS sent successfully (Stubbed)");
        } catch (Exception e) {
            log.error("Failed to send SMS to {}", phoneNumber, e);
        }
    }
}
