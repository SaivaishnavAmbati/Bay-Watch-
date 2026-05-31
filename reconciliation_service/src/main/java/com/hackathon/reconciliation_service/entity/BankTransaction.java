package com.hackathon.reconciliation_service.entity;


import com.hackathon.reconciliation_service.enums.TransactionStatus;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
@Entity
@Table(
        name = "bank_transactions",
        indexes = {
                @Index(
                        name = "idx_bank_txn_id",
                        columnList = "txn_id"
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BankTransaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(
            name = "txn_id",
            unique = true,
            nullable = false
    )
    private String txnId;

    @Column(nullable = false)
    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    private TransactionStatus status;

    private String sourceSystem; // MUST EXIST

    private LocalDateTime timestamp;

    private LocalDateTime createdAt;

}