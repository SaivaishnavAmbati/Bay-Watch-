package com.hackathon.batch_orchestrator_service.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class OrchestratorService {

    private final KafkaTemplate<String, String> kafkaTemplate;
    private static final String TOPIC = "orchestrator-commands";

    public void triggerJobRetry(String jobName, String parameters) {
        log.info("Triggering retry for job {} with params {}", jobName, parameters);
        publishCommand("RETRY", jobName, parameters);
    }

    public void triggerJob(String jobName, String parameters) {
        log.info("Triggering job {} with params {}", jobName, parameters);
        publishCommand("START", jobName, parameters);
    }

    private void publishCommand(String action, String jobName, String parameters) {
        String payload = String.format("{\"commandId\":\"%s\",\"action\":\"%s\",\"jobName\":\"%s\",\"parameters\":\"%s\"}",
                UUID.randomUUID().toString(), action, jobName, escapeJson(parameters));
        kafkaTemplate.send(TOPIC, jobName, payload);
    }

    @KafkaListener(topics = "batch-job-events", groupId = "orchestrator-group")
    public void onBatchJobEvent(String message) {
        log.info("Received batch job event: {}", message);
        // Simple workflow sequencing based on event content
        if (message.contains("\"jobName\":\"ingestionJob\"") && message.contains("\"status\":\"COMPLETED\"")) {
            log.info("Ingestion completed. Triggering reconciliationJob...");
            triggerJob("reconciliationJob", "{}");
        } else if (message.contains("\"jobName\":\"reconciliationJob\"") && message.contains("\"status\":\"COMPLETED\"")) {
            log.info("Reconciliation completed. Triggering settlementJob...");
            triggerJob("settlementJob", "{}");
        } else if (message.contains("\"status\":\"FAILED\"")) {
            log.info("Job failed. Triggering retry logic...");
            // Extract jobName and trigger retry
            // Simple string matching for demo purposes
            if (message.contains("\"jobName\":\"ingestionJob\"")) {
                triggerJobRetry("ingestionJob", "{}");
            } else if (message.contains("\"jobName\":\"reconciliationJob\"")) {
                triggerJobRetry("reconciliationJob", "{}");
            }
        }
    }

    private static String escapeJson(String s) {
        return s == null ? "" : s.replace("\\", "\\\\").replace("\"", "\\\"");
    }
}

