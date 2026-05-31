package com.hackathon.transaction_ingestion_service.dto;

import lombok.Data;

@Data
public class DocumentMetadataDto {
    private String fileId;
    private String fileName;
    private String bucketName;
    private String s3Key;
    private String status;
}
