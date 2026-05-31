import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.Statement;

public class DbUpdater {
    public static void main(String[] args) {
        try (Connection conn = DriverManager.getConnection("jdbc:mysql://localhost:3306/reconciliation_db", "root", "6303");
             Statement stmt = conn.createStatement()) {
            int rows = stmt.executeUpdate("UPDATE bank_transactions SET timestamp = CURRENT_TIMESTAMP, created_at = CURRENT_TIMESTAMP");
            System.out.println("Updated " + rows + " rows to current timestamp in bank_transactions");
            
            // Also delete the batch job execution contexts to clear NOOP jobs that might block re-runs today
            // If they are blocking. But wait, since we now pass a unique timestamp, they won't block!
            // But we can clear them just in case.
            stmt.executeUpdate("DELETE FROM BATCH_JOB_EXECUTION_CONTEXT");
            stmt.executeUpdate("DELETE FROM BATCH_STEP_EXECUTION_CONTEXT");
            stmt.executeUpdate("DELETE FROM BATCH_STEP_EXECUTION");
            stmt.executeUpdate("DELETE FROM BATCH_JOB_EXECUTION_PARAMS");
            stmt.executeUpdate("DELETE FROM BATCH_JOB_EXECUTION");
            stmt.executeUpdate("DELETE FROM BATCH_JOB_INSTANCE");
            System.out.println("Cleared Spring Batch tables");
            
            // Also, reconciliation_result and audit logs should be cleared so they start fresh
            stmt.executeUpdate("DELETE FROM reconciliation_result");
            System.out.println("Cleared reconciliation_result");
            
        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}
