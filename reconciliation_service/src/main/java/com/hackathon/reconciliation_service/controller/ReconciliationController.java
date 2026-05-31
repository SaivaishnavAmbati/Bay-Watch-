package com.hackathon.reconciliation_service.controller;

import com.hackathon.reconciliation_service.repository.ReconciliationResultRepository;
import com.hackathon.reconciliation_service.entity.ReconciliationResult;
import lombok.RequiredArgsConstructor;
import org.springframework.batch.core.Job;
import org.springframework.batch.core.JobParameters;
import org.springframework.batch.core.JobParametersBuilder;
import org.springframework.batch.core.launch.JobLauncher;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;

import java.util.List;

@RestController
@RequestMapping("/reconciliation")
@RequiredArgsConstructor
public class ReconciliationController {

    private final JobLauncher jobLauncher;
    private final ReconciliationResultRepository resultRepository;

    @Qualifier("reconciliationJob")
    private final Job reconciliationJob;


    /*
    ============================================
            RECONCILIATION JOB
    ============================================
     */

    @PostMapping("/run")
    public String runReconciliationJob()
            throws Exception {

        JobParameters jobParameters =

                new JobParametersBuilder()

                        .addLong(
                                "startAt",
                                System.currentTimeMillis()
                        )

                        .toJobParameters();

        jobLauncher.run(
                reconciliationJob,
                jobParameters
        );

        return "Reconciliation Job Triggered Successfully";
    }

    /*
    ============================================
            FETCH RECONCILIATION RESULTS
    ============================================
     */
    @GetMapping("/results")
    public ResponseEntity<List<ReconciliationResult>> getResults() {
        return ResponseEntity.ok(resultRepository.findAll());
    }
}