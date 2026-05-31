package com.hackathon.reconciliation_service.batch.config;

import com.hackathon.reconciliation_service.batch.listener.ReconciliationSkipListener;
import com.hackathon.reconciliation_service.batch.listener.ReconciliationWriteListener;
import com.hackathon.reconciliation_service.batch.processor.ReconciliationProcessor;
import com.hackathon.reconciliation_service.entity.BankTransaction;
import com.hackathon.reconciliation_service.entity.ReconciliationResult;
import lombok.RequiredArgsConstructor;
import org.springframework.batch.core.Step;
import org.springframework.batch.core.repository.JobRepository;
import org.springframework.batch.core.step.builder.StepBuilder;
import org.springframework.batch.item.database.JpaItemWriter;
import org.springframework.batch.item.database.JpaPagingItemReader;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.task.SimpleAsyncTaskExecutor;
import org.springframework.core.task.TaskExecutor;
import org.springframework.transaction.PlatformTransactionManager;
import com.hackathon.reconciliation_service.batch.partitioner.RangePartitioner;

@Configuration
@RequiredArgsConstructor
public class ReconciliationStepConfig {

    private final JobRepository
            jobRepository;


    /*
    ============================================
            TRANSACTION MANAGER
    ============================================

    Spring Batch requires transaction management for:
    - chunk commits
    - rollback
    - restartability
    - fault recovery

     */

    private final PlatformTransactionManager
            transactionManager;


    /*
    ============================================
            READER
    ============================================
     */

    private final JpaPagingItemReader<BankTransaction>
            bankTransactionItemReader;


    /*
    ============================================
            PROCESSOR
    ============================================
     */

    private final ReconciliationProcessor
            reconciliationProcessor;


    /*
    ============================================
            WRITER
    ============================================
     */

    private final JpaItemWriter<ReconciliationResult>
            reconciliationResultItemWriter;


    /*
    ============================================
            LISTENER
    ============================================
     */

    private final ReconciliationSkipListener
            reconciliationSkipListener;

    private final ReconciliationWriteListener
            reconciliationWriteListener;


    /*
    ============================================
            RECONCILIATION STEP
    ============================================
     */

    @Bean
    public TaskExecutor reconciliationTaskExecutor() {
        org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor executor = new org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor();
        executor.setCorePoolSize(4);
        executor.setMaxPoolSize(10);
        executor.setQueueCapacity(50);
        executor.setThreadNamePrefix("reconciliation-thread-");
        executor.initialize();
        return executor;
    }

    @Bean
    public RangePartitioner reconciliationPartitioner() {
        return new RangePartitioner();
    }

    @Bean
    public Step masterReconciliationStep() {
        return new StepBuilder("masterReconciliationStep", jobRepository)
                .partitioner("reconciliationStep", reconciliationPartitioner())
                .step(reconciliationStep())
                .taskExecutor(reconciliationTaskExecutor())
                .gridSize(4)
                .build();
    }

    @Bean
    public Step reconciliationStep() {

        return new StepBuilder(
                "reconciliationStep",
                jobRepository
        )

                /*
                ============================================
                        CHUNK PROCESSING
                ============================================

                Process:
                100 records at a time

                Flow:
                read -> process -> write -> commit

                 */

                .<BankTransaction,
                        ReconciliationResult>chunk(
                        100,
                        transactionManager
                )


                /*
                ============================================
                        READER
                ============================================
                 */

                .reader(
                        bankTransactionItemReader
                )


                /*
                ============================================
                        PROCESSOR
                ============================================
                 */

                .processor(
                        reconciliationProcessor
                )


                /*
                ============================================
                        WRITER
                ============================================
                 */

                .writer(
                        reconciliationResultItemWriter
                )


                /*
                ============================================
                        FAULT TOLERANCE
                ============================================

                Enables:
                - skip logic
                - retry logic
                - recovery
                - resilient execution

                 */

                .faultTolerant()


                /*
                ============================================
                        SKIP LOGIC
                ============================================

                Skip malformed/bad records
                without failing the job.

                 */

                .skip(
                        IllegalArgumentException.class
                )

                .skipLimit(100)


                /*
                ============================================
                        RETRY LOGIC
                ============================================

                Retry temporary/transient failures.

                Useful for:
                - DB timeouts
                - deadlocks
                - temporary network issues

                 */

                .retry(
                        Exception.class
                )

                .retryLimit(3)


                /*
                ============================================
                        LISTENER
                ============================================

                Tracks:
                - skipped records
                - failures
                - audit logs

                 */

                .listener(
                        reconciliationSkipListener
                )
                .listener(
                        reconciliationWriteListener
                )


                /*
                ============================================
                        BUILD STEP
                ============================================
                 */

                .build();
    }
}