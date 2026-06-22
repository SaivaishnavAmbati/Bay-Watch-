package com.hackathon.reconciliation_service.batch.listener;

import com.hackathon.reconciliation_service.entity.ReconciliationResult;
import lombok.extern.slf4j.Slf4j;
import org.springframework.batch.core.ItemWriteListener;
import org.springframework.batch.item.Chunk;
import org.springframework.stereotype.Component;

@Component
@Slf4j
public class ReconciliationWriteListener implements ItemWriteListener<ReconciliationResult> {

    @Override
    public void afterWrite(Chunk<? extends ReconciliationResult> items) {
        log.debug("Wrote {} reconciliation result records", items.size());
    }
}
