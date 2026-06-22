package com.hackathon.reconciliation_service.batch.processor;

import com.hackathon.reconciliation_service.entity.BankTransaction;
import com.hackathon.reconciliation_service.entity.GatewayTransactionStaging;
import com.hackathon.reconciliation_service.entity.ReconciliationResult;
import com.hackathon.reconciliation_service.enums.ReconciliationStatus;
import com.hackathon.reconciliation_service.repository.GatewayTransactionStagingRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.batch.item.ItemProcessor;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.Optional;

@Slf4j
@Component
@RequiredArgsConstructor
public class ReconciliationProcessor
        implements ItemProcessor<
        BankTransaction,
        ReconciliationResult> {

    private final GatewayTransactionStagingRepository
            gatewayTransactionStagingRepository;

    @Override
    public ReconciliationResult process(
            BankTransaction bankTransaction
    ) throws Exception {

        /*
        ============================================
                VALIDATION
        ============================================
         */

        if (bankTransaction == null) {

            throw new IllegalArgumentException(
                    "Bank transaction cannot be null"
            );
        }

        if (bankTransaction.getTxnId() == null
                || bankTransaction.getTxnId().isBlank()) {

            throw new IllegalArgumentException(
                    "Transaction ID cannot be null or empty"
            );
        }

        if (bankTransaction.getAmount() == null) {

            throw new IllegalArgumentException(
                    "Transaction amount cannot be null"
            );
        }

        if (bankTransaction.getStatus() == null) {

            throw new IllegalArgumentException(
                    "Transaction status cannot be null"
            );
        }


        /*
        ============================================
                PROCESSING TIMESTAMP
        ============================================
         */

        LocalDateTime reconciledTime =
                LocalDateTime.now();


        /*
        ============================================
                FETCH GATEWAY TRANSACTION
        ============================================
         */

        Optional<GatewayTransactionStaging>
                optionalGatewayTransaction;

        try {

            optionalGatewayTransaction =

                    gatewayTransactionStagingRepository
                            .findByTxnId(
                                    bankTransaction.getTxnId()
                            );

        } catch (Exception ex) {

            log.error(
                    "Database lookup failed for txnId: {}",
                    bankTransaction.getTxnId(),
                    ex
            );

            throw ex;
        }


        /*
        ============================================
                MISSING IN GATEWAY
        ============================================
         */

        if (optionalGatewayTransaction.isEmpty()) {

            log.warn(
                    "Transaction missing in gateway system: {}",
                    bankTransaction.getTxnId()
            );

            return ReconciliationResult.builder()

                    .txnId(
                            bankTransaction.getTxnId()
                    )

                    .reconciliationStatus(
                            ReconciliationStatus.MISSING_IN_GATEWAY
                    )

                    .mismatchReason(
                            "Transaction is missing in gateway system"
                    )

                    .bankStatus(
                            bankTransaction
                                    .getStatus()
                                    .name()
                    )

                    .gatewayStatus(null)

                    .sourceSystem(
                            bankTransaction.getSourceSystem()
                    )

                    .bankAmount(
                            bankTransaction.getAmount()
                    )

                    .reconciledAt(
                            reconciledTime
                    )

                    .build();
        }


        /*
        ============================================
                EXTRACT GATEWAY TRANSACTION
        ============================================
         */

        GatewayTransactionStaging gatewayTransaction =
                optionalGatewayTransaction.get();


        /*
        ============================================
                VALIDATE GATEWAY TRANSACTION
        ============================================
         */

        if (gatewayTransaction.getAmount() == null) {

            throw new IllegalArgumentException(
                    "Gateway transaction amount cannot be null"
            );
        }

        if (gatewayTransaction.getStatus() == null) {

            throw new IllegalArgumentException(
                    "Gateway transaction status cannot be null"
            );
        }


        /*
        ============================================
                AMOUNT MISMATCH
        ============================================
         */

        if (bankTransaction.getAmount()
                .compareTo(
                        gatewayTransaction.getAmount()
                ) != 0) {

            log.warn(
                    "Amount mismatch detected for txnId: {}",
                    bankTransaction.getTxnId()
            );

            return ReconciliationResult.builder()

                    .txnId(
                            bankTransaction.getTxnId()
                    )

                    .reconciliationStatus(
                            ReconciliationStatus.AMOUNT_MISMATCH
                    )

                    .mismatchReason(
                            "Bank amount and gateway amount do not match"
                    )

                    .bankStatus(
                            bankTransaction
                                    .getStatus()
                                    .name()
                    )

                    .gatewayStatus(
                            gatewayTransaction
                                    .getStatus()
                                    .name()
                    )

                    .sourceSystem(
                            bankTransaction.getSourceSystem()
                    )

                    .bankAmount(
                            bankTransaction.getAmount()
                    )

                    .reconciledAt(
                            reconciledTime
                    )

                    .build();
        }


        /*
        ============================================
                STATUS MISMATCH
        ============================================
         */

        if (!bankTransaction.getStatus()
                .equals(
                        gatewayTransaction.getStatus()
                )) {

            log.warn(
                    "Status mismatch detected for txnId: {}",
                    bankTransaction.getTxnId()
            );

            return ReconciliationResult.builder()

                    .txnId(
                            bankTransaction.getTxnId()
                    )

                    .reconciliationStatus(
                            ReconciliationStatus.STATUS_MISMATCH
                    )

                    .mismatchReason(
                            "Bank status and gateway status do not match"
                    )

                    .bankStatus(
                            bankTransaction
                                    .getStatus()
                                    .name()
                    )

                    .gatewayStatus(
                            gatewayTransaction
                                    .getStatus()
                                    .name()
                    )

                    .sourceSystem(
                            bankTransaction.getSourceSystem()
                    )

                    .bankAmount(
                            bankTransaction.getAmount()
                    )

                    .reconciledAt(
                            reconciledTime
                    )

                    .build();
        }


        /*
        ============================================
                MATCHED
        ============================================
         */

        log.info(
                "Transaction matched successfully: {}",
                bankTransaction.getTxnId()
        );

        return ReconciliationResult.builder()

                .txnId(
                        bankTransaction.getTxnId()
                )

                .reconciliationStatus(
                        ReconciliationStatus.MATCHED
                )

                .mismatchReason(null)

                .bankStatus(
                        bankTransaction
                                .getStatus()
                                .name()
                )

                .gatewayStatus(
                        gatewayTransaction
                                .getStatus()
                                .name()
                )

                .sourceSystem(
                        bankTransaction.getSourceSystem()
                )

                .bankAmount(
                        bankTransaction.getAmount()
                )

                .reconciledAt(
                        reconciledTime
                )

                .build();
    }
}