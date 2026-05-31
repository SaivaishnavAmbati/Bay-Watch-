package com.hackathon.reconciliation_service.batch.listener;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.batch.core.BatchStatus;
import org.springframework.batch.core.JobExecution;
import org.springframework.batch.core.JobExecutionListener;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.Map;

@Component
@Slf4j
@RequiredArgsConstructor
public class ReconciliationJobListener implements JobExecutionListener {

    private final KafkaTemplate<String, String> kafkaTemplate;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    public void beforeJob(JobExecution jobExecution) {
        log.info("Starting Job: {}", jobExecution.getJobInstance().getJobName());

        try {
            String auditPayload = String.format(
                "{\"eventType\":\"RECONCILIATION_STARTED\",\"sourceService\":\"RECONCILIATION-SERVICE\",\"userId\":\"1\",\"status\":\"START\"}"
            );
            log.info("Publishing RECONCILIATION_STARTED audit event to Kafka: {}", auditPayload);
            kafkaTemplate.send("audit-log-events", auditPayload);
        } catch (Exception e) {
            log.error("Failed to send audit log", e);
        }
    }

    @Override
    public void afterJob(JobExecution jobExecution) {
        String jobName = jobExecution.getJobInstance().getJobName();
        BatchStatus status = jobExecution.getStatus();
        log.info("Job {} completed with status: {}", jobName, status);

        try {
            String auditPayload = String.format(
                "{\"eventType\":\"RECONCILIATION_COMPLETED\",\"sourceService\":\"RECONCILIATION-SERVICE\",\"userId\":\"1\",\"status\":\"%s\"}",
                status == BatchStatus.COMPLETED ? "SUCCESS" : "FAILED"
            );
            log.info("Publishing RECONCILIATION_COMPLETED audit event to Kafka: {}", auditPayload);
            kafkaTemplate.send("audit-log-events", auditPayload);
        } catch (Exception e) {
            log.error("Failed to send audit log", e);
        }

        if ("reconciliationJob".equals(jobName)) {
            try {
                Map<String, Object> payload = new HashMap<>();
                payload.put("jobName", jobName);
                payload.put("status", status.name());
                payload.put("startTime", jobExecution.getStartTime().toString());
                payload.put("endTime", jobExecution.getEndTime().toString());
                payload.put("exitDescription", jobExecution.getExitStatus().getExitDescription());
                
                // Set default system email to receive the notification
                payload.put("adminEmail", "admin@bankreconciliation.com");

                String message = objectMapper.writeValueAsString(payload);
                kafkaTemplate.send("reconciliation-completed", message);
                log.info("Sent reconciliation-completed event to Kafka: {}", message);
            } catch (Exception e) {
                log.error("Failed to send reconciliation job completion notification to Kafka", e);
            }
        }
    }
}
