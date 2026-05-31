import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.Statement;

public class DbAuditSeeder {
    public static void main(String[] args) {
        try (Connection conn = DriverManager.getConnection("jdbc:mysql://localhost:3306/audit_db", "root", "6303");
             Statement stmt = conn.createStatement()) {
            stmt.executeUpdate("INSERT INTO audit_event (event_type, source_service, event_payload, user_id, status, created_at) VALUES ('MOCK_EVENT', 'MOCK-SERVICE', '{}', '1', 'SUCCESS', CURRENT_TIMESTAMP)");
            System.out.println("Inserted mock audit event");
        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}
