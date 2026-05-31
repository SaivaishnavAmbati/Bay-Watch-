package com.hackathon.Audit_Service.controller;

import com.hackathon.Audit_Service.entity.AuditEvent;
import com.hackathon.Audit_Service.repository.AuditRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/audit")
@RequiredArgsConstructor
@Slf4j
public class AuditController {

    private final AuditRepository auditRepository;
    private final org.springframework.kafka.core.KafkaTemplate<String, String> kafkaTemplate;

    @GetMapping("/test")
    public ResponseEntity<String> sendTestEvent() {
        String testPayload = "{\"eventType\":\"TEST_EVENT\",\"sourceService\":\"AUDIT-SERVICE\",\"userId\":\"999\",\"status\":\"SUCCESS\"}";
        log.info("Attempting to publish test event to Kafka...");
        kafkaTemplate.send("audit-log-events", testPayload)
                .whenComplete((result, ex) -> {
                    if (ex != null) {
                        log.error("Failed to publish test event to Kafka", ex);
                    } else {
                        log.info("Successfully published test event to Kafka! Topic: {}, Partition: {}, Offset: {}",
                                result.getRecordMetadata().topic(),
                                result.getRecordMetadata().partition(),
                                result.getRecordMetadata().offset());
                    }
                });
        return ResponseEntity.ok("Test audit event sent to Kafka!");
    }

    @GetMapping
    public ResponseEntity<List<AuditEvent>> getAllAudits() {
        return ResponseEntity.ok(auditRepository.findAll());
    }

    @GetMapping("/type/{eventType}")
    public ResponseEntity<List<AuditEvent>> getAuditsByType(@PathVariable String eventType) {
        return ResponseEntity.ok(auditRepository.findByEventTypeOrderByCreatedAtDesc(eventType));
    }

    @GetMapping("/source/{sourceService}")
    public ResponseEntity<List<AuditEvent>> getAuditsBySource(@PathVariable String sourceService) {
        return ResponseEntity.ok(auditRepository.findBySourceServiceOrderByCreatedAtDesc(sourceService));
    }
}
