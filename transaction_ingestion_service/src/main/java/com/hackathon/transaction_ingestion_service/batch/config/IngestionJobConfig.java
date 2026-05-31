package com.hackathon.transaction_ingestion_service.batch.config;

import com.hackathon.transaction_ingestion_service.batch.listener.IngestionJobListener;
import lombok.RequiredArgsConstructor;
import org.springframework.batch.core.Job;
import org.springframework.batch.core.Step;
import org.springframework.batch.core.job.builder.JobBuilder;
import org.springframework.batch.core.repository.JobRepository;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
@RequiredArgsConstructor
public class IngestionJobConfig {

    private final JobRepository jobRepository;
    private final IngestionJobListener ingestionJobListener;

    @Bean
    public Job ingestionJob(Step ingestionStep) {
        return new JobBuilder("ingestionJob", jobRepository)
                .start(ingestionStep)
                .listener(ingestionJobListener)
                .build();
    }
}
