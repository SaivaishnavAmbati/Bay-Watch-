package com.hackathon.transaction_ingestion_service.batch.listener;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.hackathon.transaction_ingestion_service.repository.IngestionFileLogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.batch.core.BatchStatus;
import org.springframework.batch.core.JobExecution;
import org.springframework.batch.core.JobExecutionListener;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@Component
@Slf4j
@RequiredArgsConstructor
public class IngestionJobListener implements JobExecutionListener {

    private final KafkaTemplate<String, String> kafkaTemplate;
    private final IngestionFileLogRepository ingestionFileLogRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    public void beforeJob(JobExecution jobExecution) {
        log.info("Starting Ingestion Job: {}", jobExecution.getJobInstance().getJobName());

        try {
            String auditPayload = String.format(
                "{\"eventType\":\"INGESTION_STARTED\",\"sourceService\":\"TRANSACTION-INGESTION-SERVICE\",\"userId\":\"1\",\"status\":\"START\"}"
            );
            kafkaTemplate.send("audit-log-events", auditPayload);
        } catch (Exception e) {
            log.error("Failed to send audit log", e);
        }

        Long documentId = jobExecution.getJobParameters().getLong("documentId");
        if (documentId != null) {
            ingestionFileLogRepository.findById(documentId).ifPresent(row -> {
                row.setStatus("RUNNING");
                row.setUpdatedAt(LocalDateTime.now());
                ingestionFileLogRepository.save(row);
            });
        }
    }

    @Override
    public void afterJob(JobExecution jobExecution) {
        String jobName = jobExecution.getJobInstance().getJobName();
        BatchStatus status = jobExecution.getStatus();
        log.info("Job {} completed with status: {}", jobName, status);

        try {
            String auditPayload = String.format(
                "{\"eventType\":\"INGESTION_COMPLETED\",\"sourceService\":\"TRANSACTION-INGESTION-SERVICE\",\"userId\":\"1\",\"status\":\"%s\"}",
                status == BatchStatus.COMPLETED ? "SUCCESS" : "FAILED"
            );
            kafkaTemplate.send("audit-log-events", auditPayload);
        } catch (Exception e) {
            log.error("Failed to send audit log", e);
        }

        if (status == BatchStatus.COMPLETED) {
            try {
                String sourceSystem = jobExecution.getJobParameters().getString("sourceSystem");
                String businessDate = jobExecution.getJobParameters().getString("businessDate");
                Long documentId = jobExecution.getJobParameters().getLong("documentId");
                String bucketName = jobExecution.getJobParameters().getString("bucketName");
                String s3Key = jobExecution.getJobParameters().getString("s3Key");
                Long userId = jobExecution.getJobParameters().getLong("userId");

                Map<String, Object> payload = new HashMap<>();
                payload.put("jobName", jobName);
                payload.put("status", status.name());
                payload.put("sourceSystem", sourceSystem == null || sourceSystem.isBlank() ? null : sourceSystem);
                payload.put("businessDate", businessDate == null || businessDate.isBlank() ? null : businessDate);
                payload.put("documentId", documentId);
                payload.put("bucketName", bucketName);
                payload.put("s3Key", s3Key);
                payload.put("userId", userId == null ? 1L : userId);

                String message = objectMapper.writeValueAsString(payload);
                kafkaTemplate.send("transactions-ingested", message);
                log.info("Sent transactions-ingested event to Kafka: {}", message);

                if (documentId != null) {
                    ingestionFileLogRepository.findById(documentId).ifPresent(row -> {
                        row.setStatus("COMPLETED");
                        row.setUpdatedAt(LocalDateTime.now());
                        ingestionFileLogRepository.save(row);
                    });
                }
            } catch (Exception e) {
                log.error("Failed to send ingestion job completion event to Kafka", e);
            }
        } else if (status == BatchStatus.FAILED) {
            Long documentId = jobExecution.getJobParameters().getLong("documentId");
            if (documentId != null) {
                ingestionFileLogRepository.findById(documentId).ifPresent(row -> {
                    row.setStatus("FAILED");
                    row.setErrorMessage("Ingestion job failed");
                    row.setUpdatedAt(LocalDateTime.now());
                    ingestionFileLogRepository.save(row);
                });
            }
        }
    }
}
