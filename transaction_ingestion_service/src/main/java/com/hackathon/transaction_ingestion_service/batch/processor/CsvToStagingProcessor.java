package com.hackathon.transaction_ingestion_service.batch.processor;

import com.hackathon.transaction_ingestion_service.dto.TransactionCsvDto;
import com.hackathon.transaction_ingestion_service.entity.GatewayTransactionStaging;
import com.hackathon.transaction_ingestion_service.repository.GatewayTransactionStagingRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.batch.item.ItemProcessor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class CsvToStagingProcessor implements ItemProcessor<TransactionCsvDto, GatewayTransactionStaging> {

    private final GatewayTransactionStagingRepository stagingRepository;

    @Override
    public GatewayTransactionStaging process(TransactionCsvDto item) {
        if (item == null) {
            throw new IllegalArgumentException("Empty CSV row");
        }
        if (item.getTxnId() == null || item.getTxnId().isBlank()) {
            throw new IllegalArgumentException("Missing txnId");
        }
        if (item.getAmount() == null) {
            throw new IllegalArgumentException("Missing amount");
        }
        if (item.getAmount().signum() < 0) {
            throw new IllegalArgumentException("Invalid amount (negative)");
        }
        if (item.getStatus() == null) {
            throw new IllegalArgumentException("Missing status");
        }

        if (stagingRepository.existsById(item.getTxnId())) {
            return null; // de-dupe
        }

        GatewayTransactionStaging entity = new GatewayTransactionStaging();
        entity.setTxnId(item.getTxnId());
        entity.setAmount(item.getAmount());
        entity.setStatus(item.getStatus());
        return entity;
    }
}
