package com.hackathon.Settlement_Service.service;

import com.hackathon.Settlement_Service.entity.Settlement;
import com.hackathon.Settlement_Service.repository.SettlementRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class SettlementService {

    private final SettlementRepository settlementRepository;
    private final RestTemplate restTemplate;
    private final KafkaTemplate<String, String> kafkaTemplate;

    private static final String BATCH_EVENT_TOPIC = "batch-job-events";

    public void runSettlementFlow() {
        log.info("Starting settlement flow...");
        try {
            // 1. Fetch matched transactions from reconciliation service
            ResponseEntity<List<Map<String, Object>>> response = restTemplate.exchange(
                    "http://RECONCILIATION-SERVICE/reconciliation/results",
                    HttpMethod.GET,
                    null,
                    new ParameterizedTypeReference<List<Map<String, Object>>>() {}
            );

            List<Map<String, Object>> results = response.getBody();
            int processedCount = 0;

            if (results != null) {
                for (Map<String, Object> r : results) {
                    String status = (String) r.get("reconciliationStatus");
                    
                    // We only settle matched transactions
                    if ("MATCHED".equals(status)) {
                        String txnId = (String) r.get("txnId");
                        
                        // Prevent duplicate settlement
                        if (settlementRepository.findByTransactionId(txnId).isPresent()) {
                            log.debug("Transaction {} is already settled. Skipping.", txnId);
                            continue;
                        }

                        // Determine amount (either bankAmount or gatewayAmount)
                        Object bankAmountObj = r.get("bankAmount");
                        BigDecimal amount = BigDecimal.ZERO;
                        if (bankAmountObj != null) {
                            if (bankAmountObj instanceof Number) {
                                amount = BigDecimal.valueOf(((Number) bankAmountObj).doubleValue());
                            } else {
                                amount = new BigDecimal(bankAmountObj.toString());
                            }
                        }

                        String sourceSystem = (String) r.get("sourceSystem");

                        Settlement settlement = Settlement.builder()
                                .transactionId(txnId)
                                .amount(amount)
                                .sourceSystem(sourceSystem != null ? sourceSystem : "Unknown")
                                .status("SETTLED")
                                .settlementDate(LocalDateTime.now())
                                .build();

                        settlementRepository.save(settlement);
                        processedCount++;
                    }
                }
            }

            log.info("Settlement flow completed. Settled {} transactions.", processedCount);
            // 2. Publish completed event back to the orchestrator
            publishBatchJobEvent("COMPLETED");

        } catch (Exception e) {
            log.error("Error occurred during settlement flow", e);
            publishBatchJobEvent("FAILED");
        }
    }

    private void publishBatchJobEvent(String status) {
        String payload = String.format("{\"jobName\":\"settlementJob\",\"status\":\"%s\",\"timestamp\":%d}",
                status, System.currentTimeMillis());
        log.info("Publishing settlementJob completion status: {}", payload);
        kafkaTemplate.send(BATCH_EVENT_TOPIC, "settlementJob", payload);
    }
}
