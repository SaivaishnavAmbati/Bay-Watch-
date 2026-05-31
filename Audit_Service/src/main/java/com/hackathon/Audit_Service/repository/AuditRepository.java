package com.hackathon.Audit_Service.repository;

import com.hackathon.Audit_Service.entity.AuditEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AuditRepository extends JpaRepository<AuditEvent, Long> {
    List<AuditEvent> findByEventTypeOrderByCreatedAtDesc(String eventType);
    List<AuditEvent> findBySourceServiceOrderByCreatedAtDesc(String sourceService);
}
