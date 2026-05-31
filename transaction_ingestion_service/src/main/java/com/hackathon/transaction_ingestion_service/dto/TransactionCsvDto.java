package com.hackathon.transaction_ingestion_service.dto;

import com.hackathon.transaction_ingestion_service.enums.TransactionStatus;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class TransactionCsvDto {

    private String txnId;

    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    private TransactionStatus status;
}
