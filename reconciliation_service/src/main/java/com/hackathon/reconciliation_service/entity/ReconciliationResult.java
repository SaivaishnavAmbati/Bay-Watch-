package com.hackathon.reconciliation_service.entity;

import com.hackathon.reconciliation_service.enums.ReconciliationStatus;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
@Entity
@Table(
        name = "reconciliation_result",
        indexes = {
                @Index(
                        name = "idx_recon_txn_id",
                        columnList = "txn_id"
                ),
                @Index(
                        name = "idx_recon_status",
                        columnList = "reconciliation_status"
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReconciliationResult {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "txn_id")
    private String txnId;

    @Enumerated(EnumType.STRING)
    @Column(name = "reconciliation_status")
    private ReconciliationStatus reconciliationStatus;

    @Column(name = "mismatch_reason")
    private String mismatchReason;

    private String bankStatus;

    private String gatewayStatus;

    @Column(name = "source_system")
    private String sourceSystem;

    @Column(name = "bank_amount")
    private java.math.BigDecimal bankAmount;

    @Column(name = "reconciled_at")
    private LocalDateTime reconciledAt;

}