package com.hackathon.reconciliation_service.batch.config;

import com.hackathon.reconciliation_service.batch.listener.ReconciliationJobListener;
import lombok.RequiredArgsConstructor;
import org.springframework.batch.core.Job;
import org.springframework.batch.core.job.builder.JobBuilder;
import org.springframework.batch.core.repository.JobRepository;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
@RequiredArgsConstructor
public class ReconciliationJobConfig {

    private final JobRepository jobRepository;
    private final ReconciliationStepConfig reconciliationStepConfig;
    private final ReconciliationJobListener reconciliationJobListener;


    /*
    ============================================
            RECONCILIATION JOB
    ============================================
     */

    @Bean
    public Job reconciliationJob() {

        return new JobBuilder(
                "reconciliationJob",
                jobRepository
        )

                /*
                ============================================
                        START STEP
                ============================================
                 */

                .start(
                        reconciliationStepConfig
                                .masterReconciliationStep()
                )

                .listener(reconciliationJobListener)

                /*
                ============================================
                        FUTURE FLOW
                ============================================

                Later we can add:

                .next(validationStep())
                .next(reportingStep())
                .next(notificationStep())

                 */

                /*
                ============================================
                        BUILD JOB
                ============================================
                 */

                .build();
    }
}