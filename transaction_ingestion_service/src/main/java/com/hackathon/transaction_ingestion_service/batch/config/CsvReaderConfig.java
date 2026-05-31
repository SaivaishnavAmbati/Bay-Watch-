package com.hackathon.transaction_ingestion_service.batch.config;

import com.hackathon.transaction_ingestion_service.dto.TransactionCsvDto;
import org.springframework.batch.core.configuration.annotation.StepScope;
import org.springframework.batch.item.file.FlatFileItemReader;
import org.springframework.batch.item.file.builder.FlatFileItemReaderBuilder;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.FileSystemResource;
import software.amazon.awssdk.core.sync.ResponseTransformer;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.HeadObjectRequest;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;
import software.amazon.awssdk.services.s3.model.S3Exception;

import java.nio.file.Files;
import java.nio.file.Path;


@Configuration
public class CsvReaderConfig {

    @Bean
    @StepScope
    public FlatFileItemReader<TransactionCsvDto> transactionCsvReader(
            S3Client s3Client,
            @Value("#{jobParameters['bucketName']}") String bucketName,
            @Value("#{jobParameters['s3Key']}") String s3Key
    ) {
        if (bucketName == null || bucketName.isBlank() || s3Key == null || s3Key.isBlank()) {
            throw new IllegalArgumentException("Missing required job parameters: bucketName and s3Key");
        }

        Path tempFile;
        try {
            tempFile = Files.createTempFile("ingestion-", ".csv");
            Files.delete(tempFile);
        } catch (Exception e) {
            throw new IllegalStateException("Failed to create temp file for ingestion", e);
        }

        try {
            s3Client.headObject(HeadObjectRequest.builder().bucket(bucketName).key(s3Key).build());
        } catch (NoSuchKeyException e) {
            throw new IllegalArgumentException("S3 key not found: " + s3Key, e);
        } catch (S3Exception e) {
            throw new IllegalArgumentException("Failed to access S3 object: s3://" + bucketName + "/" + s3Key, e);
        }

        try {
            s3Client.getObject(
                    GetObjectRequest.builder().bucket(bucketName).key(s3Key).build(),
                    ResponseTransformer.toFile(tempFile)
            );
        } catch (Exception e) {
            throw new IllegalStateException("Failed to download CSV from S3 for ingestion", e);
        }

        return new FlatFileItemReaderBuilder<TransactionCsvDto>()
                .name("transactionCsvReader")
                .resource(new FileSystemResource(tempFile.toFile()))
                .delimited()
                .names("txnId", "amount", "status")
                .targetType(TransactionCsvDto.class)
                .linesToSkip(1)
                .build();
    }
}
