package com.hackathon.notificationservice.kafka;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.hackathon.notificationservice.util.EmailTemplateHelper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import jakarta.mail.internet.MimeMessage;
import org.springframework.stereotype.Service;

@Service
public class PaymentSuccessNotificationListener {

    @Autowired
    private JavaMailSender mailSender;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @KafkaListener(topics = "payment-success", groupId = "notification-service-group")
    public void handlePaymentSuccess(String message) {
        try {
            JsonNode event = objectMapper.readTree(message);
            String userEmail = event.get("userEmail").asText();
            String amountPaid = event.get("amountPaid").asText();
            String status = event.get("status").asText();

            if ("SUCCESS".equals(status)) {
                sendEmail(userEmail, amountPaid);
            }

        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    private void sendEmail(String toAddress, String amount) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            
            helper.setTo(toAddress);
            helper.setSubject("Payment Successful - Bay Watch");

            String bodyText = "Dear Customer,\n\n"
                    + "We have successfully received your payment of INR " + amount + ".\n"
                    + "Thank you for choosing Bay Watch!\n\n"
                    + "Regards,\n"
                    + "Bay Watch Billing Team";

            String htmlContent = EmailTemplateHelper.wrapWithHtmlTemplate("Payment Successful", bodyText);
            helper.setText(htmlContent, true);

            mailSender.send(message);
            System.out.println("Payment success email sent to " + toAddress);
        } catch (Exception e) {
            System.err.println("Failed to send payment success email: " + e.getMessage());
        }
    }
}
