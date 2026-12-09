package com.human.mini_prj.rag;

import com.human.mini_prj.rag.dto.IndexReqDto;
import com.human.mini_prj.rag.dto.IndexResDto;
import com.human.mini_prj.rag.dto.QueryReqDto;
import com.human.mini_prj.rag.dto.QueryResDto;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.MediaType;
import org.springframework.http.client.MultipartBodyBuilder;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.util.function.Supplier;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

// BoardService -> RagClient -> FastAPI

// FastAPI 호출 담당
@Component // Spring Container에 Bean 등록
@RequiredArgsConstructor  // 생성자를 통한 의존성 주입을 자동으로 만들어 줌
public class RagClient {
    private static final Pattern DETAIL = Pattern.compile("\"detail\"\\s*:\\s*\"([^\"]*)\"");
    private final RestClient ragRestClient;

    public int index(IndexReqDto req) {
        IndexResDto res = call("색인", () -> ragRestClient.post()
                .uri("/index")
                .contentType(MediaType.APPLICATION_JSON)
                .body(req)
                .retrieve()
                .body(IndexResDto.class));
        return res == null ? 0 : res.chunks();
    }

    public int indexWithFile(IndexReqDto req, Path pdf, String fileName) {
        MultipartBodyBuilder body = new MultipartBodyBuilder();
        body.part("meta", req, MediaType.APPLICATION_JSON);   // /index 와 같은 JSON (필드가 늘어도 그대로 전달)
        body.part("fileName", fileName);                      // 한글 이름은 본문 값으로 (헤더 인코딩 문제 회피)
        body.part("file", new FileSystemResource(pdf)).contentType(MediaType.APPLICATION_PDF);
        IndexResDto res = call("첨부 색인", () -> ragRestClient.post()
                .uri("/index/file")
                .contentType(MediaType.MULTIPART_FORM_DATA)
                .body(body.build())
                .retrieve()
                .body(IndexResDto.class));
        return res == null ? 0 : res.chunks();
    }

    public void delete(Long boardId) {
        call("삭제", () -> ragRestClient.delete()
                .uri("/index/{boardId}", boardId)
                .retrieve()
                .toBodilessEntity());
    }

    public QueryResDto query(QueryReqDto req) {
        return call("질의", () -> ragRestClient.post()
                .uri("/query")
                .contentType(MediaType.APPLICATION_JSON)
                .body(req)
                .retrieve()
                .body(QueryResDto.class));
    }

    // 타입 변수를 사용하므로 어떤 객체 타입이든 반환 가능
    private <T> T call(String action, Supplier<T> request) {
        try {
            return request.get();
        } catch (ResourceAccessException e) {          // 연결 실패 · 시간 초과
            throw new RagUnavailableException("AI 서비스에 연결할 수 없습니다.", e);
        } catch (RestClientResponseException e) {      // 401 · 422 · 502 등 오류 응답
            throw new RagUnavailableException("AI 서비스 " + action + " 오류 (" + e.getStatusCode().value() + ")" + detailOf(e), e);
        } catch (RestClientException e) {
            throw new RagUnavailableException("AI 서비스 " + action + " 실패", e);
        }
    }

    private static String detailOf(RestClientResponseException e) {
        Matcher m = DETAIL.matcher(e.getResponseBodyAsString(StandardCharsets.UTF_8));
        return m.find() ? ": " + m.group(1) : "";
    }

}
