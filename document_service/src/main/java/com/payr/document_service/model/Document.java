package com.payr.document_service.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "documents")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Document {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long userId;

    private String fileName;

    private String fileType;

    @Column(nullable = false)
    private String bucketName;

    @Column(nullable = false)
    private String s3Key;

    private String s3Url;

    private LocalDateTime uploadedAt;

    @Column(nullable = false)
    private String status;

    private Long sizeBytes;

    private String sha256;

    private String sourceSystem;

    private String businessDate;

    @Column(length = 2000)
    private String errorMessage;

}