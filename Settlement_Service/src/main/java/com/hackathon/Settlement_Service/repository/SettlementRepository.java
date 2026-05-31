package com.hackathon.Settlement_Service.repository;

import com.hackathon.Settlement_Service.entity.Settlement;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface SettlementRepository extends JpaRepository<Settlement, Long> {
    Optional<Settlement> findByTransactionId(String transactionId);
}
