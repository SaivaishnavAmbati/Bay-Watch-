package com.hackathon.Batch_Orchestrator_Service.controller;


import com.hackathon.Batch_Orchestrator_Service.service.OrchestratorService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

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
