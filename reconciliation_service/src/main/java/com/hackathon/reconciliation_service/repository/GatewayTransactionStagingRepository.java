package com.hackathon.reconciliation_service.repository;

import com.hackathon.reconciliation_service.entity.GatewayTransactionStaging;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface GatewayTransactionStagingRepository extends JpaRepository<GatewayTransactionStaging,String> {


    Optional<GatewayTransactionStaging> findByTxnId(String txnId);
}
