package com.hackathon.transaction_ingestion_service.dto;

import lombok.Data;

@Data
public class IngestionRequest {
    private String fileId;
    private String sourceSystem;
    private String businessDate;
}
