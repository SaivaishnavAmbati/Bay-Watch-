package com.hackathon.transaction_ingestion_service.repository;

import com.hackathon.transaction_ingestion_service.entity.IngestionFileLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface IngestionFileLogRepository extends JpaRepository<IngestionFileLog, Long> {
}

