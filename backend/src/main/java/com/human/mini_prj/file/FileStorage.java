package com.human.mini_prj.file;

import com.human.mini_prj.exception.CustomException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.UUID;

@Component
public class FileStorage {
    private static final byte[] PDF_SIGNATURE = "%PDF-".getBytes();
    private final Path root;

    public FileStorage(@Value("${app.upload-dir:./uploads}") String uploadDir) throws IOException {
        this.root = Path.of(uploadDir).toAbsolutePath().normalize();
        Files.createDirectories(root);
    }

    // PDF 인지 "내용"으로 확인한 뒤 UUID 이름으로 저장 → 저장한 이름을 돌려줌
    public String savePdf(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new CustomException("EMPTY_FILE", "파일이 비어 있습니다.");
        }
        try (InputStream in = file.getInputStream()) {
            byte[] head = in.readNBytes(PDF_SIGNATURE.length);
            if (!Arrays.equals(head, PDF_SIGNATURE)) {   // 확장자(.pdf)만 바꾼 파일은 여기서 걸림
                throw new CustomException("NOT_PDF", "PDF 파일만 올릴 수 있습니다.");
            }
        } catch (IOException e) {
            throw new CustomException("FILE_READ_ERROR", "파일을 읽을 수 없습니다.");
        }
        String storedName = UUID.randomUUID() + ".pdf";
        try {
            file.transferTo(root.resolve(storedName));
        } catch (IOException e) {
            throw new IllegalStateException("파일 저장 실패: " + e.getMessage(), e);
        }
        return storedName;
    }

    public Path path(String storedName) {
        Path p = root.resolve(storedName).normalize();
        if (!p.startsWith(root)) {                        // ../ 로 폴더 밖을 가리키는 이름 차단
            throw new CustomException("BAD_FILE_NAME", "잘못된 파일 이름입니다.");
        }
        return p;
    }

    public void delete(String storedName) {
        try {
            Files.deleteIfExists(path(storedName));
        } catch (IOException ignored) {
            // 파일 삭제 실패는 게시글 삭제를 막지 않음
        }
    }
}
