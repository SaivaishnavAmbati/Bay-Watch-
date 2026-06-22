package com.hackathon.notificationservice.service.impl;

import com.hackathon.notificationservice.dto.NotificationRequest;
import com.hackathon.notificationservice.model.NotificationLog;
import com.hackathon.notificationservice.repository.NotificationRepository;
import com.hackathon.notificationservice.service.NotificationService;
import com.hackathon.notificationservice.util.EmailTemplateHelper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import jakarta.mail.internet.MimeMessage;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
@Slf4j
public class NotificationServiceImpl implements NotificationService {

    private final JavaMailSender mailSender;
    private final NotificationRepository repository;

    public void sendEmail(NotificationRequest request) {

        try {
            MimeMessage message = mailSender.createMimeMessage();
            // set multipart to true to support attachments
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setTo(request.getEmail());
            helper.setSubject(request.getSubject());
            
            String htmlContent = EmailTemplateHelper.wrapWithHtmlTemplate(request.getSubject(), request.getMessage());
            helper.setText(htmlContent, true);

            // Add attachment if present
            if (request.getAttachmentBytes() != null && request.getAttachmentBytes().length > 0) {
                String fileName = request.getAttachmentFileName() != null ? request.getAttachmentFileName() : "attachment.csv";
                helper.addAttachment(fileName, new ByteArrayResource(request.getAttachmentBytes()));
                log.info("Attaching file {} to email", fileName);
            }

            mailSender.send(message);

            repository.save(
                    NotificationLog.builder()
                            .userId(request.getUserId())
                            .email(request.getEmail())
                            .notificationType(request.getNotificationType())
                            .message(request.getMessage())
                            .status("SENT")
                            .sentAt(LocalDateTime.now())
                            .build()
            );

            log.info("Email sent successfully to {}", request.getEmail());

        } catch (Exception ex) {

            repository.save(
                    NotificationLog.builder()
                            .userId(request.getUserId())
                            .email(request.getEmail())
                            .notificationType(request.getNotificationType())
                            .message(request.getMessage())
                            .status("FAILED")
                            .sentAt(LocalDateTime.now())
                            .build()
            );

            log.error("Email sending failed", ex);
            throw new RuntimeException("Email sending failed");
        }
    }
}
