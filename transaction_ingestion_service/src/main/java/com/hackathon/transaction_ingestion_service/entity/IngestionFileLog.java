package com.hackathon.transaction_ingestion_service.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Data;

import java.time.LocalDateTime;

@Entity
@Table(name = "ingestion_file_log")
@Data
public class IngestionFileLog {

    @Id
    private Long documentId;

    @Column(nullable = false)
    private String bucketName;

    @Column(nullable = false, length = 1024)
    private String s3Key;

    private String sha256;

    private Long sizeBytes;

    private String sourceSystem;

    private String businessDate;

    @Column(nullable = false)
    private String status; // RECEIVED, RUNNING, COMPLETED, FAILED

    @Column(length = 2000)
    private String errorMessage;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;
}

