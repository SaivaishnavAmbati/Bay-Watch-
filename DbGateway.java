import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.Statement;

public class DbGateway {
    public static void main(String[] args) {
        try (Connection conn = DriverManager.getConnection("jdbc:mysql://localhost:3306/reconciliation_db", "root", "6303");
             Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery("SELECT * FROM gateway_transaction_staging")) {
            while (rs.next()) {
                System.out.println(rs.getString("txn_id") + " - " + rs.getString("business_date"));
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}
