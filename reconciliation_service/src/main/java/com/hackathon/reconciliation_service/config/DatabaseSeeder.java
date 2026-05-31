package com.hackathon.reconciliation_service.config;

import com.hackathon.reconciliation_service.entity.BankTransaction;
import com.hackathon.reconciliation_service.enums.TransactionStatus;
import com.hackathon.reconciliation_service.repository.BankTransactionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Component
@RequiredArgsConstructor
@Slf4j
public class DatabaseSeeder implements CommandLineRunner {

    private final BankTransactionRepository bankTransactionRepository;

    @Override
    public void run(String... args) throws Exception {
        long count = bankTransactionRepository.count();
        if (count == 0) {
            log.info("Seeding bank transactions table...");
            LocalDateTime today = LocalDateTime.now();

            bankTransactionRepository.save(BankTransaction.builder()
                    .txnId("TXN1001")
                    .amount(new BigDecimal("5000.00"))
                    .status(TransactionStatus.SUCCESS)
                    .sourceSystem("HDFC")
                    .timestamp(today)
                    .createdAt(today)
                    .build());

            bankTransactionRepository.save(BankTransaction.builder()
                    .txnId("TXN1002")
                    .amount(new BigDecimal("2500.00"))
                    .status(TransactionStatus.SUCCESS)
                    .sourceSystem("HDFC")
                    .timestamp(today)
                    .createdAt(today)
                    .build());

            bankTransactionRepository.save(BankTransaction.builder()
                    .txnId("TXN1003")
                    .amount(new BigDecimal("7500.00"))
                    .status(TransactionStatus.SUCCESS)
                    .sourceSystem("HDFC")
                    .timestamp(today)
                    .createdAt(today)
                    .build());

            bankTransactionRepository.save(BankTransaction.builder()
                    .txnId("TXN1005")
                    .amount(new BigDecimal("3000.00"))
                    .status(TransactionStatus.SUCCESS)
                    .sourceSystem("HDFC")
                    .timestamp(today)
                    .createdAt(today)
                    .build());

            log.info("Successfully seeded 4 bank transactions.");
        } else {
            log.info("Bank transactions table already has {} records, skipping seeding.", count);
        }
    }
}
