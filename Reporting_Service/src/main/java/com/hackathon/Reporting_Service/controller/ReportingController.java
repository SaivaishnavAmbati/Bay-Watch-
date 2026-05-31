package com.hackathon.Reporting_Service.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestTemplate;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
@Slf4j
public class ReportingController {

    private final RestTemplate restTemplate;

    @GetMapping("/mismatches/csv")
    public ResponseEntity<byte[]> downloadMismatchesCsv() {
        log.info("Generating mismatches CSV report...");
        StringBuilder csvContent = new StringBuilder("TransactionId,SourceSystem,Amount,Status,Reason\n");

        try {
            // Fetch reconciliation results from the reconciliation service dynamically via Eureka
            ResponseEntity<List<Map<String, Object>>> response = restTemplate.exchange(
                    "http://RECONCILIATION-SERVICE/reconciliation/results",
                    HttpMethod.GET,
                    null,
                    new ParameterizedTypeReference<List<Map<String, Object>>>() {}
            );

            List<Map<String, Object>> results = response.getBody();
            if (results != null) {
                for (Map<String, Object> r : results) {
                    String status = (String) r.get("reconciliationStatus");
                    // Filter out MATCHED transactions to report only mismatches
                    if (status != null && !"MATCHED".equals(status)) {
                        String txnId = (String) r.get("txnId");
                        String bankStatus = (String) r.get("bankStatus");
                        String gatewayStatus = (String) r.get("gatewayStatus");
                        String mismatchReason = (String) r.get("mismatchReason");
                        String sourceSystem = (String) r.get("sourceSystem");

                        csvContent.append(String.format("%s,%s,%s,%s,%s\n",
                                txnId != null ? txnId : "",
                                sourceSystem != null ? sourceSystem : "Unknown",
                                bankStatus != null ? bankStatus : "",
                                status,
                                mismatchReason != null ? mismatchReason : ""
                        ));
                    }
                }
            }
        } catch (Exception e) {
            log.error("Failed to fetch reconciliation results for CSV export", e);
            csvContent.append("ERROR,Could not fetch results from reconciliation service,,,\n");
        }

        byte[] csvBytes = csvContent.toString().getBytes();
        
        HttpHeaders headers = new HttpHeaders();
        headers.set(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=mismatches.csv");
        headers.setContentType(MediaType.parseMediaType("text/csv"));

        return ResponseEntity.ok()
                .headers(headers)
                .body(csvBytes);
    }
}
