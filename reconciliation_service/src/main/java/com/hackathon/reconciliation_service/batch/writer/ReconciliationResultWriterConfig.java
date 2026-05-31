package com.hackathon.reconciliation_service.batch.writer;

import com.hackathon.reconciliation_service.entity.ReconciliationResult;
import jakarta.persistence.EntityManagerFactory;
import lombok.RequiredArgsConstructor;
import org.springframework.batch.item.database.JpaItemWriter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
@RequiredArgsConstructor
public class ReconciliationResultWriterConfig {

    private final EntityManagerFactory entityManagerFactory;

    @Bean
    public JpaItemWriter<ReconciliationResult>
    reconciliationItemWriter() throws Exception {

        JpaItemWriter<ReconciliationResult> writer =
                new JpaItemWriter<>();

        writer.setEntityManagerFactory(
                entityManagerFactory
        );

//      Validate configuration

        writer.afterPropertiesSet();

        return writer;
    }
}