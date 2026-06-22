package com.hackathon.reconciliation_service.batch.reader;

import com.hackathon.reconciliation_service.entity.BankTransaction;
import jakarta.persistence.EntityManagerFactory;
import lombok.RequiredArgsConstructor;
import org.springframework.batch.core.configuration.annotation.StepScope;
import org.springframework.batch.item.database.JpaPagingItemReader;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.HashMap;
import java.util.Map;

@Configuration
@RequiredArgsConstructor
public class BankTransactionReaderConfig {

    private final EntityManagerFactory entityManagerFactory;

    @Bean
    @StepScope
    public JpaPagingItemReader<BankTransaction> bankTransactionItemReader(
            @Value("#{jobParameters['sourceSystem']}") String sourceSystem,
            @Value("#{jobParameters['businessDate']}") String businessDate,
            @Value("#{stepExecutionContext['minId']}") Integer minId,
            @Value("#{stepExecutionContext['maxId']}") Integer maxId

    ) {

        JpaPagingItemReader<BankTransaction> reader =
                new JpaPagingItemReader<>();

        reader.setName("bankTransactionReader");

        reader.setEntityManagerFactory(entityManagerFactory);

        /*
         * ENTERPRISE QUERY
         * - filtered by source system
         * - filtered by business date
         * - ordered for safe paging
         */
        String effBusinessDate = (businessDate != null && !businessDate.isEmpty()) ? businessDate : java.time.LocalDate.now().toString();
        String effSourceSystem = (sourceSystem != null && !sourceSystem.isEmpty()) ? sourceSystem : "HDFC";
        java.time.LocalDate date = java.time.LocalDate.parse(effBusinessDate);
        java.time.LocalDateTime startDate = date.atStartOfDay();
        java.time.LocalDateTime endDate = date.plusDays(1).atStartOfDay();

        boolean queryAll = "ALL".equalsIgnoreCase(effSourceSystem)
                || "AllBanks".equalsIgnoreCase(effSourceSystem)
                || "ALL_BANKS".equalsIgnoreCase(effSourceSystem)
                || "All_Banks".equalsIgnoreCase(effSourceSystem);

        if (queryAll) {
            reader.setQueryString(
                    "SELECT b FROM BankTransaction b " +
                            "WHERE b.timestamp >= :startDate " +
                            "AND b.timestamp < :endDate AND b.id >= :minId AND b.id <= :maxId ORDER BY b.id"
            );
        } else {
            reader.setQueryString(
                    "SELECT b FROM BankTransaction b " +
                            "WHERE b.sourceSystem = :sourceSystem AND b.timestamp >= :startDate " +
                            "AND b.timestamp < :endDate AND b.id >= :minId AND b.id <= :maxId ORDER BY b.id"
            );
        }

        Map<String, Object> params = new HashMap<>();
        if (!queryAll) {
            params.put("sourceSystem", effSourceSystem);
        }
        params.put("startDate", startDate);
        params.put("endDate", endDate);
        if (minId != null) params.put("minId", minId);
        if (maxId != null) params.put("maxId", maxId);

        reader.setParameterValues(params);

        /*
         * PERFORMANCE TUNING
         */
        reader.setPageSize(100);

        /*
         * RESTART SAFETY
         */
        reader.setSaveState(true);
        reader.setTransacted(false);

        try {
            reader.afterPropertiesSet();
        } catch (Exception e) {
            throw new RuntimeException(e);
        }

        return reader;
    }
}