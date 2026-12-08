package com.human.mini_prj.controller;

import com.human.mini_prj.dto.BoardResDto;
import com.human.mini_prj.dto.BoardWriteReqDto;
import com.human.mini_prj.dto.PageResDto;
import com.human.mini_prj.entity.BoardFile;
import com.human.mini_prj.file.FileStorage;
import com.human.mini_prj.service.BoardService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.util.List;

@Slf4j  // log 메시지 작성 하는 용도
@RestController // Restfull API를 지원하는 컨크롤러(직렬화/역직렬화) 기능을 가지고 있음
@RequestMapping("/board")   // http://localhost:8111/board/
@RequiredArgsConstructor       // 생성자를 통한 의존성 주입을 자동 생성
@CrossOrigin(origins = "http://localhost:3000")
public class BoardController {
    private final BoardService boardService;  // 의존성 주입
    private final FileStorage fileStorage;

    // 게시글 전체 조회
    @GetMapping("/list")
    // 객체를 응답으로 반환
    public ResponseEntity<List<BoardResDto>> boardList() {
        List<BoardResDto> list = boardService.getBoardList();
        return ResponseEntity.ok(list);
    }

    // 게시글 상세 조회
    @GetMapping("/{id}")
    public ResponseEntity<BoardResDto> boardDetail(@PathVariable Long id) {
        BoardResDto boardResDto = boardService.getBoardDetail(id);
        return ResponseEntity.ok(boardResDto);
    }

    // 게시글 작성
    @PostMapping("/write")
    public ResponseEntity<Boolean> boardWrite(@RequestBody BoardWriteReqDto dto) {
        boolean result = boardService.writeBoard(dto);
        return ResponseEntity.ok(result);
    }

    // 게시글 수정
    @PutMapping("/{id}")
    public ResponseEntity<Boolean> boardModify(@PathVariable Long id, @RequestBody BoardWriteReqDto dto) {
        boolean result = boardService.updateBoard(id, dto);
        return ResponseEntity.ok(result);
    }

    // 게시글 삭제
    @DeleteMapping("/{id}")
    public ResponseEntity<Boolean> boardDelete(@PathVariable Long id) {
        boolean result = boardService.deleteBoard(id);
        return ResponseEntity.ok(result);
    }

    // 게시글 목록 페이지네이션 조회
    // GET http://localhost:8111/board/list/page?page=0&size=10
    @GetMapping("/list/page")
    public ResponseEntity<PageResDto<BoardResDto>> boardListPage(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return ResponseEntity.ok(boardService.getBoardPage(page, size));
    }

    // 게시글 검색
    // GET http://localhost:8111/board/search?keyword=스프링&type=all&page=0&size=10
    @GetMapping("/search")
    public ResponseEntity<PageResDto<BoardResDto>> boardSearch(
            @RequestParam String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return ResponseEntity.ok(boardService.searchBoard(keyword, page, size));
    }

    // 게시글 작성 + PDF 첨부
    @PostMapping(value = "/write-with-file", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Long> boardWriteWithFile(@RequestParam String title,
                                                   @RequestParam(defaultValue = "") String content,
                                                   @RequestParam(required = false) MultipartFile file) {
        return ResponseEntity.ok(boardService.writeBoardWithFile(title, content, file));
    }

    @GetMapping("/file/{fileId}")
    public ResponseEntity<Resource> boardFile(@PathVariable Long fileId) {
        BoardFile f = boardService.getFile(fileId);
        Resource resource = new FileSystemResource(fileStorage.path(f.getStoredName()));
        if (!resource.exists()) {
            throw new IllegalArgumentException("서버에 파일이 없습니다: " + f.getOriginalName());
        }
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION,   // 한글 파일 이름이 깨지지 않게 UTF-8 로
                        ContentDisposition.inline().filename(f.getOriginalName(), StandardCharsets.UTF_8).build().toString())
                .body(resource);
    }

}
