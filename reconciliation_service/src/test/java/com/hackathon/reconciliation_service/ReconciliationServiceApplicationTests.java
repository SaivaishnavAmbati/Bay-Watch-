package com.hackathon.reconciliation_service;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.List;
import java.util.Map;

@SpringBootTest
class ReconciliationServiceApplicationTests {

	@Autowired
	private JdbcTemplate jdbcTemplate;

	@Autowired
	private jakarta.persistence.EntityManagerFactory entityManagerFactory;

	@Test
	void contextLoads() {
		System.out.println("DEBUG_DB: STARTING INSPECTION...");
		
		try {
			Long bankCount = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM bank_transactions", Long.class);
			System.out.println("DEBUG_DB: bank_transactions count: " + bankCount);
		} catch (Exception e) {
			System.out.println("DEBUG_DB: Error querying bank_transactions: " + e.getMessage());
		}

		try {
			Long stagingCount = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM gateway_transaction_staging", Long.class);
			System.out.println("DEBUG_DB: gateway_transaction_staging count: " + stagingCount);
		} catch (Exception e) {
			System.out.println("DEBUG_DB: Error querying gateway_transaction_staging: " + e.getMessage());
		}

		try {
			Long resultCount = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM reconciliation_result", Long.class);
			System.out.println("DEBUG_DB: reconciliation_result count: " + resultCount);
			if (resultCount > 0) {
				List<Map<String, Object>> breakdown = jdbcTemplate.queryForList("SELECT reconciliation_status, COUNT(*) as cnt FROM reconciliation_result GROUP BY reconciliation_status");
				System.out.println("DEBUG_DB: Status breakdown: " + breakdown);
			}
		} catch (Exception e) {
			System.out.println("DEBUG_DB: Error querying reconciliation_result: " + e.getMessage());
		}

		try {
			List<Map<String, Object>> matches = jdbcTemplate.queryForList(
				"SELECT * FROM bank_transactions WHERE source_system = ? AND DATE(timestamp) = ?",
				"HDFC", java.time.LocalDate.now().toString()
			);
			System.out.println("DEBUG_DB: SQL Query matching today's bank transactions count: " + matches.size());
			if (!matches.isEmpty()) {
				System.out.println("DEBUG_DB: Match samples: " + matches);
			}
		} catch (Exception e) {
			System.out.println("DEBUG_DB: Error executing matching SQL query: " + e.getMessage());
		}

		try {
			jakarta.persistence.EntityManager em = entityManagerFactory.createEntityManager();
			
			// Test original JPQL query style
			long countOriginal = em.createQuery(
				"SELECT COUNT(b) FROM BankTransaction b WHERE b.sourceSystem = :sourceSystem AND DATE(b.timestamp) = :businessDate", Long.class)
				.setParameter("sourceSystem", "HDFC")
				.setParameter("businessDate", java.time.LocalDate.now().toString())
				.getSingleResult();
			System.out.println("DEBUG_DB: JPQL Original (String Date) count: " + countOriginal);

			// Test index-friendly JPQL range style
			java.time.LocalDate today = java.time.LocalDate.now();
			java.time.LocalDateTime start = today.atStartOfDay();
			java.time.LocalDateTime end = today.plusDays(1).atStartOfDay();
			
			long countRange = em.createQuery(
				"SELECT COUNT(b) FROM BankTransaction b WHERE b.sourceSystem = :sourceSystem AND b.timestamp >= :start AND b.timestamp < :end", Long.class)
				.setParameter("sourceSystem", "HDFC")
				.setParameter("start", start)
				.setParameter("end", end)
				.getSingleResult();
			System.out.println("DEBUG_DB: JPQL Range (LocalDateTime) count: " + countRange);
			
			em.close();
		} catch (Exception e) {
			System.out.println("DEBUG_DB: Error running JPQL comparison queries: " + e.getMessage());
			e.printStackTrace();
		}

		System.out.println("DEBUG_DB: END OF INSPECTION.");
	}

}


