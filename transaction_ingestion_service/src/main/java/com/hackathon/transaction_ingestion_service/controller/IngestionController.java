package com.hackathon.transaction_ingestion_service.controller;

import com.hackathon.transaction_ingestion_service.dto.DocumentMetadataDto;
import com.hackathon.transaction_ingestion_service.dto.IngestionRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.batch.core.Job;
import org.springframework.batch.core.JobParameters;
import org.springframework.batch.core.JobParametersBuilder;
import org.springframework.batch.core.launch.JobLauncher;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;

@RestController
@RequiredArgsConstructor
public class IngestionController {

    private final JobLauncher jobLauncher;
    private final RestTemplate restTemplate;

    @Qualifier("ingestionJob")
    private final Job ingestionJob;

    @PostMapping("/reconciliation/ingest")
    public String runIngestionJob(@RequestBody IngestionRequest request) throws Exception {

        // Fetch document metadata from Document Service
        String documentServiceUrl = "http://DOCUMENT-SERVICE/api/documents/" + request.getFileId();
        DocumentMetadataDto document = restTemplate.getForObject(documentServiceUrl, DocumentMetadataDto.class);

        if (document == null || document.getBucketName() == null) {
            throw new IllegalArgumentException("Document not found or missing metadata for fileId: " + request.getFileId());
        }

        JobParameters jobParameters =
                new JobParametersBuilder()
                        .addLong("startAt", System.currentTimeMillis())
                        .addString("fileId", request.getFileId())
                        .addString("bucketName", document.getBucketName())
                        .addString("s3Key", document.getS3Key())
                        .addString("sourceSystem", request.getSourceSystem())
                        .addString("businessDate", request.getBusinessDate())
                        .toJobParameters();

        jobLauncher.run(ingestionJob, jobParameters);

        return "Ingestion Job Triggered Successfully";
    }
}
