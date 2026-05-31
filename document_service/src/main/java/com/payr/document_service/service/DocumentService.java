package com.payr.document_service.service;


import com.payr.document_service.dto.DocumentResponseDTO;
import org.springframework.web.multipart.MultipartFile;

public interface DocumentService {

    DocumentResponseDTO uploadFile(Long userId, MultipartFile file);

    DocumentResponseDTO uploadFile(
            Long userId,
            String sourceSystem,
            String businessDate,
            String expectedSha256,
            MultipartFile file
    );

    byte[] downloadFile(Long documentId);

    DocumentResponseDTO getUpload(Long documentId);
}

