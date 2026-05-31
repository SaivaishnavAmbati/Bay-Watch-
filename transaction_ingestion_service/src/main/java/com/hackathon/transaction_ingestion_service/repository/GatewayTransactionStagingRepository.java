package com.hackathon.transaction_ingestion_service.repository;

import com.hackathon.transaction_ingestion_service.entity.GatewayTransactionStaging;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface GatewayTransactionStagingRepository
        extends JpaRepository<GatewayTransactionStaging, String> {

    Optional<GatewayTransactionStaging> findByTxnId(String txnId);
}
