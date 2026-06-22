package com.hackathon.Batch_Orchestrator_Service;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;

@SpringBootApplication
@EnableDiscoveryClient
public class BatchOrchestratorServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(BatchOrchestratorServiceApplication.class, args);
    }
}
