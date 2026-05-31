package com.hackathon.reconciliation_service.enums;

public enum ReconciliationStatus {
    MATCHED,
    AMOUNT_MISMATCH,
    STATUS_MISMATCH,
    MISSING_TRANSACTION,
    MISSING_IN_GATEWAY
}
