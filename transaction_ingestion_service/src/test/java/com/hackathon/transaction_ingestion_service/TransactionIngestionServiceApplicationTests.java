package com.hackathon.transaction_ingestion_service;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.core.sync.ResponseTransformer;
import java.nio.file.Files;
import java.nio.file.Path;

@SpringBootTest
class TransactionIngestionServiceApplicationTests {

    @Autowired
    private S3Client s3Client;

    @Test
    void testS3Download() {
        String bucketName = "reconciliation-bucket1";
        String s3Key = "1/891b693e-1928-4404-a80b-b3f74c33b8b9_transactions_large_test_data.csv";
        try {
            Path tempFile = Files.createTempFile("test-ingestion-", ".csv");
            System.out.println("TESTING S3 DOWNLOAD...");
            s3Client.getObject(
                    GetObjectRequest.builder().bucket(bucketName).key(s3Key).build(),
                    ResponseTransformer.toFile(tempFile)
            );
            System.out.println("TEST S3 DOWNLOAD SUCCESSFUL: " + tempFile.toAbsolutePath());
        } catch (Exception e) {
            System.err.println("TEST S3 DOWNLOAD FAILED WITH EXCEPTION:");
            e.printStackTrace();
        }
    }
}
