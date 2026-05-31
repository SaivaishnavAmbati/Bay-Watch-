package com.hackathon.transaction_ingestion_service.batch.config;

import com.hackathon.transaction_ingestion_service.entity.GatewayTransactionStaging;
import jakarta.persistence.EntityManagerFactory;
import org.springframework.batch.item.database.JpaItemWriter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class StagingWriterConfig {

    @Bean
    public JpaItemWriter<GatewayTransactionStaging> stagingWriter(
            EntityManagerFactory entityManagerFactory
    ) {
        JpaItemWriter<GatewayTransactionStaging> writer = new JpaItemWriter<>();
        writer.setEntityManagerFactory(entityManagerFactory);
        return writer;
    }
}
