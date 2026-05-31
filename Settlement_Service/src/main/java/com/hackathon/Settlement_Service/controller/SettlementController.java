package com.hackathon.Settlement_Service.controller;

import com.hackathon.Settlement_Service.entity.Settlement;
import com.hackathon.Settlement_Service.repository.SettlementRepository;
import com.hackathon.Settlement_Service.service.SettlementService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/settlement")
@RequiredArgsConstructor
@Slf4j
public class SettlementController {

    private final SettlementRepository settlementRepository;
    private final SettlementService settlementService;

    @GetMapping("/all")
    public ResponseEntity<List<Settlement>> getAllSettlements() {
        return ResponseEntity.ok(settlementRepository.findAll());
    }

    @GetMapping("/summary")
    public ResponseEntity<Map<String, Object>> getSettlementSummary() {
        List<Settlement> settlements = settlementRepository.findAll();
        
        BigDecimal totalAmount = settlements.stream()
                .filter(s -> "SETTLED".equals(s.getStatus()))
                .map(Settlement::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        long settledCount = settlements.stream().filter(s -> "SETTLED".equals(s.getStatus())).count();
        long failedCount = settlements.stream().filter(s -> "FAILED".equals(s.getStatus())).count();

        Map<String, Object> summary = new HashMap<>();
        summary.put("totalSettledAmount", totalAmount);
        summary.put("settledCount", settledCount);
        summary.put("failedCount", failedCount);
        summary.put("totalCount", settlements.size());

        return ResponseEntity.ok(summary);
    }

    @PostMapping("/trigger")
    public ResponseEntity<String> triggerSettlement() {
        log.info("Ad-hoc manual settlement flow triggered via REST controller.");
        new Thread(settlementService::runSettlementFlow).start();
        return ResponseEntity.ok("Settlement flow triggered successfully.");
    }
}
