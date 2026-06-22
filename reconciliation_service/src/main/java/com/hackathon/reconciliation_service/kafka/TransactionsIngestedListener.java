package com.hackathon.reconciliation_service.kafka;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.batch.core.Job;
import org.springframework.batch.core.JobParameters;
import org.springframework.batch.core.JobParametersBuilder;
import org.springframework.batch.core.launch.JobLauncher;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
@Slf4j
@RequiredArgsConstructor
public class TransactionsIngestedListener {

    private final JobLauncher jobLauncher;

    @Qualifier("reconciliationJob")
    private final Job reconciliationJob;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @KafkaListener(topics = "transactions-ingested", groupId = "reconciliation-service-group")
    public void handleTransactionsIngested(String message) {
        log.info("Received transactions-ingested event: {}", message);
        try {
            JsonNode event = objectMapper.readTree(message);
            String sourceSystem = event.has("sourceSystem") ? event.get("sourceSystem").asText() : null;
            String businessDate = event.has("businessDate") ? event.get("businessDate").asText() : null;
            Long userId = event.has("userId") ? event.get("userId").asLong() : null;

            if (sourceSystem == null || businessDate == null) {
                log.error("Missing sourceSystem or businessDate in transactions-ingested event");
                return;
            }

            log.info("Triggering reconciliationJob automatically for sourceSystem: {}, businessDate: {}", sourceSystem, businessDate);

            JobParameters jobParameters = new JobParametersBuilder()
                    .addLong("startAt", System.currentTimeMillis())
                    .addString("sourceSystem", sourceSystem)
                    .addString("businessDate", businessDate)
                    .addLong("userId", userId == null ? 1L : userId)
                    .toJobParameters();

            jobLauncher.run(reconciliationJob, jobParameters);
            log.info("Reconciliation job triggered successfully from Kafka event");

        } catch (Exception e) {
            log.error("Failed to trigger reconciliation job from Kafka event", e);
        }
    }
}
