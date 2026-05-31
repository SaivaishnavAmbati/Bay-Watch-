package com.hackathon.reconciliation_service.repository;

import com.hackathon.reconciliation_service.entity.ReconciliationResult;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReconciliationResultRepository extends JpaRepository<ReconciliationResult, Long> {
}