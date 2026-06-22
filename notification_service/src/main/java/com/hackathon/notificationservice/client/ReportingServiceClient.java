package com.hackathon.notificationservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;

@FeignClient(name = "reporting-service", path = "/api/reports")
public interface ReportingServiceClient {

    @GetMapping("/mismatches/csv")
    ResponseEntity<byte[]> downloadMismatchesCsv();
}
