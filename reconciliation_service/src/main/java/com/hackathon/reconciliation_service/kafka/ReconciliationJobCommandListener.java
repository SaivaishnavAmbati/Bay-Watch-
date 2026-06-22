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
@RequiredArgsConstructor
@Slf4j
public class ReconciliationJobCommandListener {

    private final JobLauncher jobLauncher;

    @Qualifier("reconciliationJob")
    private final Job reconciliationJob;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @KafkaListener(topics = "orchestrator-commands", groupId = "reconciliation-service-group")
    public void onOrchestrationCommand(String message) {
        log.info("Received orchestrator command event: {}", message);
        try {
            JsonNode event = objectMapper.readTree(message);
            String jobName = event.has("jobName") ? event.get("jobName").asText() : null;
            String action = event.has("action") ? event.get("action").asText() : null;

            if ("reconciliationJob".equals(jobName) && ("START".equals(action) || "RETRY".equals(action))) {
                log.info("Orchestrator command matches reconciliationJob ({}). Triggering job...", action);

                String sourceSystem = "HDFC";
                String businessDate = java.time.LocalDate.now().toString();
                Long userId = 1L;

                if (event.has("parameters")) {
                    String rawParams = event.get("parameters").asText();
                    if (rawParams != null && !rawParams.isBlank() && rawParams.startsWith("{")) {
                        try {
                            JsonNode paramsNode = objectMapper.readTree(rawParams);
                            if (paramsNode.has("sourceSystem")) {
                                sourceSystem = paramsNode.get("sourceSystem").asText();
                            }
                            if (paramsNode.has("businessDate")) {
                                businessDate = paramsNode.get("businessDate").asText();
                            }
                            if (paramsNode.has("userId")) {
                                userId = paramsNode.get("userId").asLong();
                            }
                        } catch (Exception ex) {
                            log.warn("Failed to parse inner job parameters from: {}", rawParams);
                        }
                    }
                }

                JobParameters jobParameters = new JobParametersBuilder()
                        .addLong("startAt", System.currentTimeMillis())
                        .addString("sourceSystem", sourceSystem)
                        .addString("businessDate", businessDate)
                        .addLong("userId", userId)
                        .toJobParameters();

                jobLauncher.run(reconciliationJob, jobParameters);
                log.info("Reconciliation job triggered successfully from Orchestrator command listener");
            }
        } catch (Exception e) {
            log.error("Failed to trigger reconciliation job in response to orchestrator command", e);
        }
    }
}
