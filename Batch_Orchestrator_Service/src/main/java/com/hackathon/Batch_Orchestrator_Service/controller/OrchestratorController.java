package com.hackathon.batch_orchestrator_service.controller;

import com.hackathon.batch_orchestrator_service.service.OrchestratorService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/orchestrator")
@RequiredArgsConstructor
public class OrchestratorController {

    private final OrchestratorService orchestratorService;

    @PostMapping("/retry")
    public ResponseEntity<String> triggerRetry(@RequestParam String jobName, @RequestParam String parameters) {
        orchestratorService.triggerJobRetry(jobName, parameters);
        return ResponseEntity.ok("Retry triggered for job: " + jobName);
    }

    @PostMapping("/trigger")
    public ResponseEntity<String> triggerJob(@RequestParam String jobName, @RequestParam String parameters) {
        orchestratorService.triggerJob(jobName, parameters);
        return ResponseEntity.ok("Job triggered: " + jobName);
    }
}
