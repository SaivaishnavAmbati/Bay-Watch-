package com.hackathon.notification_service.kafka;

import com.hackathon.notification_service.service.EmailNotificationService;
import com.hackathon.notification_service.service.SmsNotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class NotificationEventListener {

    private final EmailNotificationService emailService;
    private final SmsNotificationService smsService;

    @Value("${admin.email:${spring.mail.username:vaishnavsai123@gmail.com}}")
    private String adminEmail;

    @Value("${admin.phone:+1234567890}")
    private String adminPhone;

    @KafkaListener(topics = "batch-job-events", groupId = "notification-group")
    public void onBatchJobEvent(String message) {
        log.info("Received batch event for notification: {}", message);
        if (message.contains("\"status\":\"FAILED\"")) {
            String subject = "ALERT: Batch Job Failed";
            String text = "A batch job has failed. Details: " + message;
            emailService.sendEmail(adminEmail, subject, text);
            smsService.sendSms(adminPhone, text);
        }
    }

    @KafkaListener(topics = "reconciliation-mismatch-events", groupId = "notification-group")
    public void onMismatchEvent(String message) {
        log.info("Received mismatch event for notification: {}", message);
        String subject = "WARNING: Reconciliation Mismatch Detected";
        String text = "Mismatch details: " + message;
        emailService.sendEmail(adminEmail, subject, text);
    }
}
