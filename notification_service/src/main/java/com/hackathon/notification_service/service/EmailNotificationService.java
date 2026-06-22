package com.hackathon.notification_service.service;

import com.hackathon.notificationservice.util.EmailTemplateHelper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import jakarta.mail.internet.MimeMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailNotificationService {

    private final JavaMailSender javaMailSender;

    public void sendEmail(String to, String subject, String text) {
        log.info("Sending HTML email to {}: {}", to, subject);
        try {
            MimeMessage message = javaMailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            
            helper.setTo(to);
            helper.setSubject(subject);
            
            String htmlContent = EmailTemplateHelper.wrapWithHtmlTemplate(subject, text);
            helper.setText(htmlContent, true);
            
            javaMailSender.send(message);
            log.info("Email sent successfully.");
        } catch (Exception e) {
            log.error("Failed to send email to {}", to, e);
        }
    }
}
