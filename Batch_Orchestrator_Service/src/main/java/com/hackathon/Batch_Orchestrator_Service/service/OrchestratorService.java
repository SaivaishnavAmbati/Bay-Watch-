package com.hackathon.Batch_Orchestrator_Service.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class OrchestratorService {

    private static final String TOPIC = "orchestrator-commands";

    private final KafkaTemplate<String, String> kafkaTemplate;
    private final ObjectMapper objectMapper = new ObjectMapper();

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
                UUID.randomUUID(), action, jobName, escapeJson(parameters));
        kafkaTemplate.send(TOPIC, jobName, payload);
    }

    @KafkaListener(topics = "batch-job-events", groupId = "orchestrator-group")
    public void onBatchJobEvent(String message) {
        log.info("Received batch job event: {}", message);
        try {
            JsonNode jsonNode = objectMapper.readTree(message);
            String sourceSystem = jsonNode.has("sourceSystem") ? jsonNode.get("sourceSystem").asText() : null;
            String businessDate = jsonNode.has("businessDate") ? jsonNode.get("businessDate").asText() : null;
            Long userId = jsonNode.has("userId") ? jsonNode.get("userId").asLong() : null;

            Map<String, Object> paramsMap = new HashMap<>();
            if (sourceSystem != null) paramsMap.put("sourceSystem", sourceSystem);
            if (businessDate != null) paramsMap.put("businessDate", businessDate);
            if (userId != null) paramsMap.put("userId", userId);
            
            String parametersJson = objectMapper.writeValueAsString(paramsMap);

            if (message.contains("\"jobName\":\"ingestionJob\"") && message.contains("\"status\":\"COMPLETED\"")) {
                log.info("Ingestion completed. Triggering reconciliationJob with params: {}", parametersJson);
                triggerJob("reconciliationJob", parametersJson);
            } else if (message.contains("\"jobName\":\"reconciliationJob\"") && message.contains("\"status\":\"COMPLETED\"")) {
                log.info("Reconciliation completed. Triggering settlementJob...");
                triggerJob("settlementJob", "{}");
            } else if (message.contains("\"status\":\"FAILED\"")) {
                log.info("Job failed. Triggering retry logic...");
                if (message.contains("\"jobName\":\"ingestionJob\"")) {
                    triggerJobRetry("ingestionJob", parametersJson);
                } else if (message.contains("\"jobName\":\"reconciliationJob\"")) {
                    triggerJobRetry("reconciliationJob", parametersJson);
                }
            }
        } catch (Exception e) {
            log.error("Failed to parse event message and trigger job with parameters, falling back to empty parameters", e);
            if (message.contains("\"jobName\":\"ingestionJob\"") && message.contains("\"status\":\"COMPLETED\"")) {
                triggerJob("reconciliationJob", "{}");
            } else if (message.contains("\"jobName\":\"reconciliationJob\"") && message.contains("\"status\":\"COMPLETED\"")) {
                triggerJob("settlementJob", "{}");
            } else if (message.contains("\"status\":\"FAILED\"")) {
                if (message.contains("\"jobName\":\"ingestionJob\"")) {
                    triggerJobRetry("ingestionJob", "{}");
                } else if (message.contains("\"jobName\":\"reconciliationJob\"")) {
                    triggerJobRetry("reconciliationJob", "{}");
                }
            }
        }
    }

    private static String escapeJson(String s) {
        return s == null ? "" : s.replace("\\", "\\\\").replace("\"", "\\\"");
    }
}
