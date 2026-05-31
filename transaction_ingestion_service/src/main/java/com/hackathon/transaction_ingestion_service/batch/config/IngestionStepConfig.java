package com.hackathon.transaction_ingestion_service.batch.config;

import com.hackathon.transaction_ingestion_service.batch.processor.CsvToStagingProcessor;
import com.hackathon.transaction_ingestion_service.dto.TransactionCsvDto;
import com.hackathon.transaction_ingestion_service.entity.GatewayTransactionStaging;
import lombok.RequiredArgsConstructor;
import org.springframework.batch.core.Step;
import org.springframework.batch.core.repository.JobRepository;
import org.springframework.batch.core.step.builder.StepBuilder;
import org.springframework.batch.item.database.JpaItemWriter;
import org.springframework.batch.item.file.FlatFileItemReader;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.transaction.PlatformTransactionManager;

@Configuration
@RequiredArgsConstructor
public class IngestionStepConfig {

    private final JobRepository jobRepository;
    private final PlatformTransactionManager transactionManager;

    @Bean
    public Step ingestionStep(
            FlatFileItemReader<TransactionCsvDto> transactionCsvReader,
            CsvToStagingProcessor csvToStagingProcessor,
            JpaItemWriter<GatewayTransactionStaging> stagingWriter
    ) {
        return new StepBuilder("ingestionStep", jobRepository)
                .<TransactionCsvDto, GatewayTransactionStaging>chunk(100, transactionManager)
                .reader(transactionCsvReader)
                .processor(csvToStagingProcessor)
                .writer(stagingWriter)
                .faultTolerant()
                .skip(IllegalArgumentException.class)
                .skipLimit(50)
                .retry(Exception.class)
                .retryLimit(3)
                .build();
    }
}
