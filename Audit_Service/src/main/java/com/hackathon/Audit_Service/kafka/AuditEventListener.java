package com.hackathon.Audit_Service.kafka;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.hackathon.Audit_Service.entity.AuditEvent;
import com.hackathon.Audit_Service.repository.AuditRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class AuditEventListener {

    private final AuditRepository auditRepository;
    private final ObjectMapper objectMapper;

    @KafkaListener(topics = "${audit.topic:audit-log-events}", groupId = "${spring.kafka.consumer.group-id:audit-service-group}")
    public void consumeAuditLog(String message) {
        log.info("Received Audit Event: {}", message);
        try {
            JsonNode root = objectMapper.readTree(message);
            
            String eventType = root.path("eventType").asText("UNKNOWN");
            String sourceService = root.path("sourceService").asText("UNKNOWN");
            String userId = root.path("userId").asText(null);
            String status = root.path("status").asText(null);
            
            AuditEvent auditEvent = AuditEvent.builder()
                    .eventType(eventType)
                    .sourceService(sourceService)
                    .userId(userId)
                    .status(status)
                    .eventPayload(message)
                    .build();

            auditRepository.save(auditEvent);
            log.info("Successfully saved audit event for {}", eventType);
            
        } catch (Exception e) {
            log.error("Failed to parse and save audit event. Payload: {}", message, e);
        }
    }
}
