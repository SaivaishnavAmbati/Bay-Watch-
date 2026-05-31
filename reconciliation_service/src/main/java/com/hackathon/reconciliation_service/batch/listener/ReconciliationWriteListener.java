package com.hackathon.reconciliation_service.batch.listener;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.hackathon.reconciliation_service.entity.ReconciliationResult;
import com.hackathon.reconciliation_service.enums.ReconciliationStatus;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.batch.core.ItemWriteListener;
import org.springframework.batch.item.Chunk;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.Map;

@Component
@Slf4j
@RequiredArgsConstructor
public class ReconciliationWriteListener implements ItemWriteListener<ReconciliationResult> {

    private final KafkaTemplate<String, String> kafkaTemplate;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    public void afterWrite(Chunk<? extends ReconciliationResult> items) {
        for (ReconciliationResult item : items) {
            if (item.getReconciliationStatus() != ReconciliationStatus.MATCHED) {
                try {
                    Map<String, Object> payload = new HashMap<>();
                    payload.put("txnId", item.getTxnId());
                    payload.put("status", item.getReconciliationStatus().name());
                    payload.put("reason", item.getMismatchReason());
                    payload.put("bankStatus", item.getBankStatus());
                    payload.put("gatewayStatus", item.getGatewayStatus());
                    payload.put("sourceSystem", item.getSourceSystem());

                    String message = objectMapper.writeValueAsString(payload);
                    kafkaTemplate.send("reconciliation-mismatch-events", item.getTxnId(), message);
                    log.info("Sent reconciliation-mismatch event to Kafka for txnId: {}, payload: {}", item.getTxnId(), message);
                } catch (Exception e) {
                    log.error("Failed to send mismatch notification to Kafka for txnId: {}", item.getTxnId(), e);
                }
            }
        }
    }
}
