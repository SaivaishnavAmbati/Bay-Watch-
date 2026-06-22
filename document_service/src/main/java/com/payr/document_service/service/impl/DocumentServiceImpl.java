package com.payr.document_service.service.impl;


import com.payr.document_service.dto.DocumentResponseDTO;
import com.payr.document_service.exception.ResourceNotFoundException;
import com.payr.document_service.model.Document;
import com.payr.document_service.repository.DocumentRepository;
import com.payr.document_service.service.DocumentService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.*;

import java.io.InputStream;
import java.security.DigestInputStream;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class DocumentServiceImpl implements DocumentService {

    private final S3Client s3Client;
    private final DocumentRepository documentRepository;
    private final KafkaTemplate<String, String> kafkaTemplate;

    @Value("${aws.bucket.name}")
    private String bucketName;

    @Value("${fileupload.events.topic:file-upload-events}")
    private String uploadEventsTopic;

    @Override
    public DocumentResponseDTO uploadFile(Long userId, MultipartFile file) {
        return uploadFile(userId, null, null, null, file);
    }

    @Override
    public DocumentResponseDTO uploadFile(Long userId, String sourceSystem, String businessDate, String expectedSha256, MultipartFile file) {

        try {
            long sizeBytes = file.getSize();

            if (expectedSha256 != null && !expectedSha256.isBlank()) {
                var existing = documentRepository.findFirstBySha256AndSizeBytesAndBucketNameAndStatus(
                        expectedSha256.trim().toLowerCase(),
                        sizeBytes,
                        bucketName,
                        "UPLOADED"
                );
                if (existing.isPresent()) {
                    return toDto(existing.get());
                }
            }

            String s3Key = userId + "/" + UUID.randomUUID() + "_" + file.getOriginalFilename();

            Document document = Document.builder()
                    .userId(userId)
                    .fileName(file.getOriginalFilename())
                    .fileType(file.getContentType())
                    .bucketName(bucketName)
                    .s3Key(s3Key)
                    .uploadedAt(LocalDateTime.now())
                    .status("UPLOADING")
                    .sizeBytes(sizeBytes)
                    .sourceSystem(sourceSystem)
                    .businessDate(businessDate)
                    .build();

            document = documentRepository.save(document);

            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            try (InputStream is = file.getInputStream();
                 DigestInputStream dis = new DigestInputStream(is, digest)) {
                s3Client.putObject(
                        PutObjectRequest.builder()
                                .bucket(bucketName)
                                .key(s3Key)
                                .contentType(file.getContentType())
                                .contentLength(sizeBytes)
                                .build(),
                        RequestBody.fromInputStream(dis, sizeBytes)
                );
            }

            String computedSha256 = HexFormat.of().formatHex(digest.digest());

            if (expectedSha256 != null && !expectedSha256.isBlank()
                    && !computedSha256.equalsIgnoreCase(expectedSha256.trim())) {
                safeDelete(bucketName, s3Key);
                document.setStatus("FAILED");
                document.setErrorMessage("Checksum mismatch (expected sha256 did not match computed sha256)");
                document.setSha256(computedSha256);
                Document saved = documentRepository.save(document);
                publishUploadFailed(saved);
                return toDto(saved);
            }

            /*
            s3Client.putObject(
                    PutObjectRequest.builder()
                            .bucket(bucketName)
                            .key(s3Key)
                            .contentType(file.getContentType())
                            .build(),
                    RequestBody.empty()
            );
            */

            String s3Url = "s3://" + bucketName + "/" + s3Key;

            document.setS3Url(s3Url);
            document.setStatus("UPLOADED");
            document.setSha256(computedSha256);
            Document saved = documentRepository.save(document);

            publishUploaded(saved);

            return toDto(saved);

        } catch (Exception e) {
            e.printStackTrace();
            throw new RuntimeException("File upload failed: " + e.getMessage(), e);
        }
    }

    @Override
    public byte[] downloadFile(Long documentId) {

        Document document = documentRepository.findById(documentId)
                .orElseThrow(() -> new ResourceNotFoundException("Document not found"));

        return s3Client.getObjectAsBytes(
                GetObjectRequest.builder()
                        .bucket(bucketName)
                        .key(document.getS3Key())
                        .build()
        ).asByteArray();
    }

    @Override
    public DocumentResponseDTO getUpload(Long documentId) {
        Document document = documentRepository.findById(documentId)
                .orElseThrow(() -> new ResourceNotFoundException("Document not found"));
        return toDto(document);
    }

    private DocumentResponseDTO toDto(Document document) {
        return DocumentResponseDTO.builder()
                .documentId(document.getId())
                .fileName(document.getFileName())
                .s3Url(document.getS3Url())
                .status(document.getStatus())
                .sha256(document.getSha256())
                .sizeBytes(document.getSizeBytes())
                .bucketName(document.getBucketName())
                .s3Key(document.getS3Key())
                .sourceSystem(document.getSourceSystem())
                .businessDate(document.getBusinessDate())
                .errorMessage(document.getErrorMessage())
                .build();
    }

    private void safeDelete(String bucket, String key) {
        try {
            s3Client.deleteObject(DeleteObjectRequest.builder().bucket(bucket).key(key).build());
        } catch (Exception ignored) {
        }
    }

    private void publishUploaded(Document document) {
        String payload = String.format(
                "{\"eventType\":\"FILE_UPLOADED\",\"documentId\":%d,\"bucket\":\"%s\",\"key\":\"%s\",\"sha256\":\"%s\",\"sizeBytes\":%d,\"sourceSystem\":%s,\"businessDate\":%s,\"userId\":%d}",
                document.getId(),
                escapeJson(document.getBucketName()),
                escapeJson(document.getS3Key()),
                escapeJson(document.getSha256()),
                document.getSizeBytes() == null ? 0 : document.getSizeBytes(),
                document.getSourceSystem() == null ? "null" : "\"" + escapeJson(document.getSourceSystem()) + "\"",
                document.getBusinessDate() == null ? "null" : "\"" + escapeJson(document.getBusinessDate()) + "\"",
                document.getUserId() != null ? document.getUserId() : 1L
        );
        kafkaTemplate.send(uploadEventsTopic, String.valueOf(document.getId()), payload);

        try {
            String auditPayload = String.format(
                    "{\"eventType\":\"FILE_UPLOADED\",\"sourceService\":\"DOCUMENT-SERVICE\",\"userId\":\"%s\",\"status\":\"SUCCESS\"}",
                    document.getUserId() != null ? document.getUserId() : "1"
            );
            kafkaTemplate.send("audit-log-events", auditPayload);
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    private void publishUploadFailed(Document document) {
        String payload = String.format(
                "{\"eventType\":\"FILE_UPLOAD_FAILED\",\"documentId\":%d,\"bucket\":\"%s\",\"key\":\"%s\",\"sha256\":%s,\"sizeBytes\":%d,\"errorMessage\":%s}",
                document.getId(),
                escapeJson(document.getBucketName()),
                escapeJson(document.getS3Key()),
                document.getSha256() == null ? "null" : "\"" + escapeJson(document.getSha256()) + "\"",
                document.getSizeBytes() == null ? 0 : document.getSizeBytes(),
                document.getErrorMessage() == null ? "null" : "\"" + escapeJson(document.getErrorMessage()) + "\""
        );
        kafkaTemplate.send(uploadEventsTopic, String.valueOf(document.getId()), payload);

        try {
            String auditPayload = String.format(
                    "{\"eventType\":\"FILE_UPLOAD_FAILED\",\"sourceService\":\"DOCUMENT-SERVICE\",\"userId\":\"%s\",\"status\":\"FAILED\"}",
                    document.getUserId() != null ? document.getUserId() : "1"
            );
            kafkaTemplate.send("audit-log-events", auditPayload);
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    private static String escapeJson(String s) {
        return s == null ? "" : s.replace("\\", "\\\\").replace("\"", "\\\"");
    }
}
