package com.hackathon.transaction_ingestion_service.entity;

import com.hackathon.transaction_ingestion_service.enums.TransactionStatus;
import jakarta.persistence.*;
import lombok.Data;

import java.math.BigDecimal;

@Entity
@Table(name = "gateway_transaction_staging")
@Data
public class GatewayTransactionStaging {

    @Id
    private String txnId;

    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    private TransactionStatus status;
}
