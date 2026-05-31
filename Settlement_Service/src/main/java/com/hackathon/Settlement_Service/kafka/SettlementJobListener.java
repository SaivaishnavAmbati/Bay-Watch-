package com.hackathon.Settlement_Service.kafka;

import com.hackathon.Settlement_Service.service.SettlementService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class SettlementJobListener {

    private final SettlementService settlementService;

    @KafkaListener(topics = "orchestrator-commands", groupId = "settlement-service-group")
    public void onOrchestrationCommand(String message) {
        log.info("Received orchestrator command event: {}", message);
        
        // Simple JSON content checking to see if it is a trigger for our job
        if (message.contains("\"jobName\":\"settlementJob\"") && message.contains("\"action\":\"START\"")) {
            log.info("Orchestrator command matches settlementJob (START). Triggering settlement flow...");
            try {
                settlementService.runSettlementFlow();
            } catch (Exception e) {
                log.error("Failed to run settlement flow in response to orchestrator command", e);
            }
        }
    }
}
