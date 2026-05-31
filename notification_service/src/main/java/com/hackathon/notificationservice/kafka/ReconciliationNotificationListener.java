package com.hackathon.notificationservice.kafka;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.hackathon.notificationservice.dto.NotificationRequest;
import com.hackathon.notificationservice.service.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

@Service
@Slf4j
@RequiredArgsConstructor
public class ReconciliationNotificationListener {

    private final NotificationService notificationService;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @KafkaListener(topics = "reconciliation-completed", groupId = "notification-service-group")
    public void handleReconciliationCompleted(String message) {
        log.info("Received reconciliation-completed event: {}", message);
        try {
            JsonNode event = objectMapper.readTree(message);
            String jobName = event.get("jobName").asText();
            String status = event.get("status").asText();
            String startTime = event.get("startTime").asText();
            String endTime = event.get("endTime").asText();
            String exitDescription = event.has("exitDescription") ? event.get("exitDescription").asText() : "N/A";
            String adminEmail = event.has("adminEmail") ? event.get("adminEmail").asText() : "admin@bankreconciliation.com";

            StringBuilder emailMessage = new StringBuilder();
            emailMessage.append("Dear Administrator,\n\n");
            emailMessage.append("The Spring Batch job '").append(jobName).append("' has finished executing.\n\n");
            emailMessage.append("Execution Details:\n");
            emailMessage.append("-----------------------------\n");
            emailMessage.append("Status: ").append(status).append("\n");
            emailMessage.append("Start Time: ").append(startTime).append("\n");
            emailMessage.append("End Time: ").append(endTime).append("\n");
            emailMessage.append("Exit Description: ").append(exitDescription).append("\n\n");
            emailMessage.append("Regards,\nBank Reconciliation System");

            NotificationRequest request = new NotificationRequest();
            request.setUserId(0L); // System admin ID
            request.setEmail(adminEmail);
            request.setSubject("Reconciliation Job " + status + " - Bank Reconciliation System");
            request.setMessage(emailMessage.toString());
            request.setNotificationType("BATCH_JOB");

            notificationService.sendEmail(request);
            log.info("Successfully processed reconciliation job notification email for {}", adminEmail);

        } catch (Exception e) {
            log.error("Failed to parse and process reconciliation completion event message", e);
        }
    }
}
