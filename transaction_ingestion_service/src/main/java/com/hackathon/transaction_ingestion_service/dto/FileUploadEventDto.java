package com.hackathon.transaction_ingestion_service.dto;

import lombok.Data;

@Data
public class FileUploadEventDto {
    private String eventType;
    private Long documentId;
    private String bucket;
    private String key;
    private String sha256;
    private Long sizeBytes;
    private String sourceSystem;
    private String businessDate;
}
