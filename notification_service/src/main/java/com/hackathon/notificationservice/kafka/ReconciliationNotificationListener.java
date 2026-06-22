package com.hackathon.notificationservice.kafka;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.hackathon.notificationservice.client.ReportingServiceClient;
import com.hackathon.notificationservice.dto.NotificationRequest;
import com.hackathon.notificationservice.service.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

@Service
@Slf4j
@RequiredArgsConstructor
public class ReconciliationNotificationListener {

    private final NotificationService notificationService;
    private final ReportingServiceClient reportingServiceClient;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Autowired
    private JdbcTemplate jdbcTemplate;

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
            String adminEmail = event.has("adminEmail") ? event.get("adminEmail").asText() : "vaishnavsai123@gmail.com";
            if ("admin@bankreconciliation.com".equals(adminEmail)) {
                adminEmail = "vaishnavsai123@gmail.com";
            }
            Long userId = event.has("userId") ? event.get("userId").asLong() : null;

            StringBuilder emailMessage = new StringBuilder();
            emailMessage.append("Dear Administrator,\n\n");
            emailMessage.append("The Spring Batch job '").append(jobName).append("' has finished executing.\n\n");
            emailMessage.append("Execution Details:\n");
            emailMessage.append("-----------------------------\n");
            emailMessage.append("Status: ").append(status).append("\n");
            emailMessage.append("Start Time: ").append(startTime).append("\n");
            emailMessage.append("End Time: ").append(endTime).append("\n");
            emailMessage.append("Exit Description: ").append(exitDescription).append("\n\n");
            emailMessage.append("Please find the attached reconciliation mismatch CSV report for detailed records.\n\n");
            emailMessage.append("Regards,\nBay Watch Systems");

            NotificationRequest request = new NotificationRequest();
            request.setUserId(0L); // System admin ID
            request.setEmail(adminEmail);
            request.setSubject("Reconciliation Job " + status + " - Bay Watch");
            request.setMessage(emailMessage.toString());
            request.setNotificationType("BATCH_JOB");

            try {
                log.info("Fetching CSV mismatch report from reporting service via Feign client");
                org.springframework.http.ResponseEntity<byte[]> reportResponse = reportingServiceClient.downloadMismatchesCsv();
                if (reportResponse.getStatusCode().is2xxSuccessful() && reportResponse.getBody() != null) {
                    request.setAttachmentBytes(reportResponse.getBody());
                    request.setAttachmentFileName("mismatches.csv");
                    log.info("Fetched mismatch CSV report successfully, size: {} bytes", reportResponse.getBody().length);
                } else {
                    log.warn("Failed to fetch CSV mismatch report, status code: {}", reportResponse.getStatusCode());
                }
            } catch (Exception e) {
                log.error("Error fetching CSV mismatch report from reporting service", e);
            }

            // 1. Send notification to Admin
            notificationService.sendEmail(request);
            log.info("Successfully processed reconciliation job notification email for Admin: {}", adminEmail);

            // 2. If triggered by an officer, send a copy to the officer
            if (userId != null && userId > 0) {
                String officerEmail = null;
                try {
                    officerEmail = jdbcTemplate.queryForObject(
                            "SELECT email FROM users WHERE id = ?",
                            String.class,
                            userId
                    );
                } catch (Exception e) {
                    log.error("Could not find user email for userId: {}", userId, e);
                }

                if (officerEmail != null && !officerEmail.isBlank() && !officerEmail.equalsIgnoreCase(adminEmail)) {
                    log.info("Triggered by officer {}, sending a duplicate notification to {}", userId, officerEmail);
                    NotificationRequest officerRequest = new NotificationRequest();
                    officerRequest.setUserId(userId);
                    officerRequest.setEmail(officerEmail);
                    officerRequest.setSubject("Reconciliation Job " + status + " - Bay Watch");
                    // Update greeting to reflect the officer
                    String officerMsgBody = emailMessage.toString().replace("Dear Administrator,", "Dear Officer,");
                    officerRequest.setMessage(officerMsgBody);
                    officerRequest.setNotificationType("BATCH_JOB");
                    officerRequest.setAttachmentBytes(request.getAttachmentBytes());
                    officerRequest.setAttachmentFileName(request.getAttachmentFileName());

                    notificationService.sendEmail(officerRequest);
                    log.info("Successfully processed reconciliation job notification email for Officer: {}", officerEmail);
                }
            }

        } catch (Exception e) {
            log.error("Failed to parse and process reconciliation completion event message", e);
        }
    }
}
