package com.payr.document_service.repository;


import com.payr.document_service.model.Document;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface DocumentRepository extends JpaRepository<Document, Long> {

    Optional<Document> findFirstBySha256AndSizeBytesAndBucketNameAndStatus(
            String sha256,
            Long sizeBytes,
            String bucketName,
            String status
    );
}

