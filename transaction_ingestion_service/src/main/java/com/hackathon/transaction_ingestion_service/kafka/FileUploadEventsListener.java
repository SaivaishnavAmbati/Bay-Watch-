package com.hackathon.transaction_ingestion_service.kafka;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.hackathon.transaction_ingestion_service.entity.IngestionFileLog;
import com.hackathon.transaction_ingestion_service.repository.IngestionFileLogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.batch.core.Job;
import org.springframework.batch.core.JobParametersBuilder;
import org.springframework.batch.core.launch.JobLauncher;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

@Component
@Slf4j
@RequiredArgsConstructor
public class FileUploadEventsListener {

    private final JobLauncher jobLauncher;

    @Qualifier("ingestionJob")
    private final Job ingestionJob;

    private final IngestionFileLogRepository ingestionFileLogRepository;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @KafkaListener(
            topics = "${fileupload.events.topic:file-upload-events}",
            groupId = "${fileupload.events.group-id:transaction-ingestion-fileupload-group}"
    )
    public void onUploadEvent(String message) {
        try {
            JsonNode event = objectMapper.readTree(message);
            String eventType = event.has("eventType") ? event.get("eventType").asText() : null;
            if (!"FILE_UPLOADED".equals(eventType)) {
                return;
            }

            Long documentId = event.has("documentId") ? event.get("documentId").asLong() : null;
            String bucket = event.has("bucket") ? event.get("bucket").asText() : null;
            String key = event.has("key") ? event.get("key").asText() : null;
            String sha256 = event.has("sha256") ? event.get("sha256").asText() : null;
            Long sizeBytes = event.has("sizeBytes") ? event.get("sizeBytes").asLong() : null;
            String sourceSystem = event.has("sourceSystem") && !event.get("sourceSystem").isNull() ? event.get("sourceSystem").asText() : null;
            String businessDate = event.has("businessDate") && !event.get("businessDate").isNull() ? event.get("businessDate").asText() : null;
            Long userId = event.has("userId") ? event.get("userId").asLong() : null;

            if (documentId == null || bucket == null || key == null) {
                log.warn("Ignoring FILE_UPLOADED event with missing documentId/bucket/key: {}", message);
                return;
            }

            var existing = ingestionFileLogRepository.findById(documentId);
            if (existing.isPresent() && "COMPLETED".equals(existing.get().getStatus())) {
                log.info("Ignoring duplicate upload event; already ingested documentId={}", documentId);
                return;
            }

            IngestionFileLog logRow = existing.orElseGet(IngestionFileLog::new);
            logRow.setDocumentId(documentId);
            logRow.setBucketName(bucket);
            logRow.setS3Key(key);
            logRow.setSha256(sha256);
            logRow.setSizeBytes(sizeBytes);
            logRow.setSourceSystem(sourceSystem);
            logRow.setBusinessDate(businessDate);
            logRow.setStatus("RECEIVED");
            if (logRow.getCreatedAt() == null) {
                logRow.setCreatedAt(LocalDateTime.now());
            }
            logRow.setUpdatedAt(LocalDateTime.now());
            ingestionFileLogRepository.save(logRow);

            var jobParams = new JobParametersBuilder()
                    .addLong("startAt", System.currentTimeMillis())
                    .addLong("documentId", documentId)
                    .addString("bucketName", bucket)
                    .addString("s3Key", key)
                    .addString("sourceSystem", sourceSystem == null ? "" : sourceSystem)
                    .addString("businessDate", businessDate == null ? "" : businessDate)
                    .addString("sha256", sha256 == null ? "" : sha256)
                    .addLong("sizeBytes", sizeBytes == null ? 0L : sizeBytes)
                    .addLong("userId", userId == null ? 1L : userId)
                    .toJobParameters();

            jobLauncher.run(ingestionJob, jobParams);
            log.info("Triggered ingestionJob for documentId={} s3://{}/{}", documentId, bucket, key);
        } catch (Exception e) {
            log.error("Failed to process file upload event", e);
        }
    }
}

