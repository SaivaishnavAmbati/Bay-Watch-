package com.hackathon.reconciliation_service.batch.listener;

import com.hackathon.reconciliation_service.entity.BankTransaction;
import com.hackathon.reconciliation_service.entity.ReconciliationResult;
import lombok.extern.slf4j.Slf4j;
import org.springframework.batch.core.SkipListener;
import org.springframework.stereotype.Component;

@Slf4j
@Component
public class ReconciliationSkipListener
        implements SkipListener<
        BankTransaction,
        ReconciliationResult> {


    /*
    ============================================
            SKIP IN READ
    ============================================

    Called when reader fails.

     */

    @Override
    public void onSkipInRead(
            Throwable throwable
    ) {

        log.error(
                "Record skipped during READ phase: {}",
                throwable.getMessage(),
                throwable
        );
    }


    /*
    ============================================
            SKIP IN PROCESS
    ============================================

    Called when processor fails.

     */

    @Override
    public void onSkipInProcess(
            BankTransaction item,
            Throwable throwable
    ) {

        log.error(
                "Transaction skipped during PROCESS phase. txnId: {}, reason: {}",
                item.getTxnId(),
                throwable.getMessage(),
                throwable
        );
    }


    /*
    ============================================
            SKIP IN WRITE
    ============================================

    Called when writer fails.

     */

    @Override
    public void onSkipInWrite(
            ReconciliationResult item,
            Throwable throwable
    ) {

        log.error(
                "Transaction skipped during WRITE phase. txnId: {}, reason: {}",
                item.getTxnId(),
                throwable.getMessage(),
                throwable
        );
    }
}