package com.hackathon.reconciliation_service.entity;


import com.hackathon.reconciliation_service.enums.TransactionStatus;
import jakarta.persistence.*;
import lombok.Data;

import java.math.BigDecimal;


/*
WHY STAGING ENTITY?

This table represents:

RAW imported gateway data

NOT reconciliation results.

This distinction is very important.
 */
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
