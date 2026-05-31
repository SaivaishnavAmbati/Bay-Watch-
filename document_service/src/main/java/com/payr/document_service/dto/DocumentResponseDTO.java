package com.payr.document_service.dto;


import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class DocumentResponseDTO {

    @com.fasterxml.jackson.annotation.JsonProperty("fileId")
    private Long documentId;
    private String fileName;
    private String s3Url;
    private String status;

    private String bucketName;
    private String s3Key;
    private Long sizeBytes;
    private String sha256;
    private String sourceSystem;
    private String businessDate;
    private String errorMessage;
}

