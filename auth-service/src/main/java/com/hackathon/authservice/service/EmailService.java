package com.hackathon.authservice.service;

import jakarta.mail.internet.MimeMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private final JavaMailSender mailSender;

    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    public void sendOtpMail(String email, String otp, String purpose) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            
            helper.setTo(email);
            helper.setSubject("Bay Watch - " + purpose + " Verification Code");

            String htmlContent = "<!DOCTYPE html>"
                + "<html>"
                + "<head>"
                + "    <meta charset=\"utf-8\">"
                + "    <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">"
                + "    <title>Bay Watch Verification</title>"
                + "</head>"
                + "<body style=\"margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased;\">"
                + "    <table width=\"100%\" border=\"0\" cellspacing=\"0\" cellpadding=\"0\" style=\"background-color: #f8fafc; padding: 40px 20px;\">"
                + "        <tr>"
                + "            <td align=\"center\">"
                + "                <table width=\"100%\" style=\"max-width: 600px; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06); border: 1px solid #e2e8f0;\" border=\"0\" cellspacing=\"0\" cellpadding=\"0\">"
                + "                    <tr>"
                + "                        <td style=\"background: linear-gradient(135deg, #1e1b4b 0%, #0f172a 100%); padding: 32px 40px; text-align: left; border-bottom: 4px solid #0d9488;\">"
                + "                            <span style=\"font-size: 24px; font-weight: 800; color: #ffffff; letter-spacing: 1px; display: inline-block;\">"
                + "                                <span style=\"color: #2dd4bf;\">BAY</span> WATCH"
                + "                            </span>"
                + "                            <div style=\"font-size: 12px; color: #94a3b8; margin-top: 4px; letter-spacing: 0.5px; font-weight: 500;\">SECURE TRANSACTION RECONCILIATION</div>"
                + "                        </td>"
                + "                    </tr>"
                + "                    <tr>"
                + "                        <td style=\"padding: 40px; color: #334155; font-size: 16px; line-height: 1.6;\">"
                + "                            <h2 style=\"margin-top: 0; color: #0f172a; font-size: 20px; font-weight: 700; border-bottom: 2px solid #f1f5f9; padding-bottom: 12px;\">"
                + "                                Verification Code"
                + "                            </h2>"
                + "                            <p style=\"color: #475569; margin-top: 20px;\">"
                + "                                Please use the verification code below to complete your <strong>" + purpose + "</strong> request."
                + "                            </p>"
                + "                            <div style=\"text-align: center; margin: 30px 0; padding: 20px; background-color: #f1f5f9; border-radius: 8px; border: 1px dashed #cbd5e1;\">"
                + "                                <span style=\"font-size: 32px; font-weight: 800; letter-spacing: 4px; color: #0f172a;\">" + otp + "</span>"
                + "                            </div>"
                + "                            <p style=\"color: #64748b; font-size: 14px; margin-top: 20px;\">"
                + "                                This code is valid for <strong>5 minutes</strong>. If you did not request this, you can safely ignore this email."
                + "                            </p>"
                + "                        </td>"
                + "                    </tr>"
                + "                    <tr>"
                + "                        <td style=\"background-color: #f8fafc; padding: 24px 40px; text-align: center; border-top: 1px solid #e2e8f0;\">"
                + "                            <p style=\"margin: 0; font-size: 12px; color: #64748b; font-weight: 500;\">"
                + "                                This is an automated notification from Bay Watch. Please do not reply directly to this email."
                + "                            </p>"
                + "                            <p style=\"margin: 8px 0 0 0; font-size: 11px; color: #94a3b8;\">"
                + "                                &copy; 2026 Bay Watch Systems. All rights reserved."
                + "                            </p>"
                + "                        </td>"
                + "                    </tr>"
                + "                </table>"
                + "            </td>"
                + "        </tr>"
                + "    </table>"
                + "</body>"
                + "</html>";

            helper.setText(htmlContent, true);
            mailSender.send(message);
        } catch (Exception e) {
            throw new RuntimeException("Failed to send OTP email", e);
        }
    }
}
