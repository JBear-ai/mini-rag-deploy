package com.human.mini_prj.service;

import com.human.mini_prj.constant.IndexStatus;
import com.human.mini_prj.dto.BoardResDto;
import com.human.mini_prj.dto.BoardWriteReqDto;
import com.human.mini_prj.dto.PageResDto;
import com.human.mini_prj.entity.Board;
import com.human.mini_prj.entity.BoardFile;
import com.human.mini_prj.entity.Member;
import com.human.mini_prj.file.FileStorage;
import com.human.mini_prj.rag.BoardIndexEvent;
import com.human.mini_prj.repository.BoardFileRepository;
import com.human.mini_prj.repository.BoardRepository;
import com.human.mini_prj.repository.CommentRepository;
import com.human.mini_prj.repository.MemberRepository;
import com.human.mini_prj.security.SecurityUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class BoardService {
    private final BoardRepository boardRepository;
    private final MemberRepository memberRepository;
    private final CommentRepository commentRepository;
    private final ApplicationEventPublisher eventPublisher;
    private final BoardFileRepository boardFileRepository;
    private final FileStorage fileStorage;


    // 게시글 전체 조회 (최신순)
    public List<BoardResDto> getBoardList() {
        List<Board> boardList = boardRepository.findAllByOrderByRegTimeDesc();
        List<BoardResDto> boardResDtoList = new ArrayList<>();
        for (Board board : boardList) {
            boardResDtoList.add(toDto(board));
        }
        return boardResDtoList;
    }


    // 게시글 상세 조회
    public BoardResDto getBoardDetail(Long id) {
        Optional<Board> board = boardRepository.findById(id);
        if (board.isEmpty()) {
            throw new IllegalArgumentException("해당 게시글이 존재하지 않습니다.");
        }
        BoardResDto dto = toDto(board.get());
        boardFileRepository.findFirstByBoardId(id).ifPresent(f -> {
            dto.setFileId(f.getId());
            dto.setFileName(f.getOriginalName());
        });
        return dto;
    }

    // 게시글 작성
    public boolean writeBoard(BoardWriteReqDto dto) {
        try {
            String email = SecurityUtil.currentEmail();          // 토큰의 이메일
            Member member = memberRepository.findByEmail(email)
                    .orElseThrow(() -> new IllegalArgumentException("해당 회원이 존재하지 않습니다: " + email));
            Board board = new Board();
            board.setTitle(dto.getTitle());
            board.setContent(dto.getContent());
            board.setMember(member);
            boardRepository.save(board);
            // 커밋이 끝나면 BoardIndexListener가 FastAPI 에 색인 요청
            eventPublisher.publishEvent(BoardIndexEvent.upsert(board.getId()));
            return true;
        } catch (Exception e) {
            log.error("게시글 작성 시 오류 발생 : {}", e.getMessage());
            return false;
        }

    }

    // 게시글 수정
    public boolean updateBoard(Long id, BoardWriteReqDto dto) {
        try {
            Board board = boardRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("해당 게시글이 존재하지 않습니다: " + id));
            checkWriter(board.getMember());
            board.setTitle(dto.getTitle());
            board.setContent(dto.getContent());
            // [RAG] 수정하는 동안은 검색 대상에서 빠지고, 다시 색인되면 READY
            board.setIndexStatus(IndexStatus.INDEXING);
            eventPublisher.publishEvent(BoardIndexEvent.upsert(id));
            return true;
        } catch (Exception e) {
            log.error("게시글 수정 시 오류 발생: {}", e.getMessage());
            return false;
        }

    }

    // 게시글 삭제
    public boolean deleteBoard(Long id) {
        try {
            Board board = boardRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("해당 게시글이 존재하지 않습니다.: " + id));
            checkWriter(board.getMember());
            commentRepository.deleteByBoardId(id);   // 댓글(FK)을 먼저 지워야 게시글 삭제 가능
            for (BoardFile f : boardFileRepository.findByBoardId(id)) {
                fileStorage.delete(f.getStoredName());
                boardFileRepository.delete(f);
            }

            boardRepository.delete(board);
            // [RAG] 벡터 DB 의 청크도 삭제 (실패해도 READY 허용목록에 없으므로 검색되지 않음)
            eventPublisher.publishEvent(BoardIndexEvent.delete(id));
            return true;
        } catch (Exception e) {
            log.error("게시글 삭제 시 오류 발생: {}", e.getMessage());
            return false;
        }
    }

    // 게시글 목록 페이지네이션 조회 (최신순)
    public PageResDto<BoardResDto> getBoardPage(int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("regTime").descending());
        Page<Board> boardPage = boardRepository.findAll(pageable);
        Page<BoardResDto> boardResDtoPage = boardPage.map(this::toDto);
        return new PageResDto<>(boardResDtoPage);
    }

    // 제목 또는 내용에 키워드 포함
    public PageResDto<BoardResDto> searchBoard(String keyword, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("regTime").descending());
        Page<Board> boardPage = boardRepository.findByTitleContainingOrContentContaining(keyword, keyword, pageable);
        Page<BoardResDto> boardResDtoPage = boardPage.map(this::toDto);
        return new PageResDto<>(boardResDtoPage);
    }

    // [RAG 10장] 게시글 작성 + PDF 첨부 → 새 글 번호
    // 예외를 그대로 던져 GlobalExceptionHandler 가 사유를 화면에 보여 줌 (writeBoard 처럼 false 로 숨기지 않음)
    public Long writeBoardWithFile(String title, String content, MultipartFile file) {
        String email = SecurityUtil.currentEmail();
        Member member = memberRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("해당 회원이 존재하지 않습니다: " + email));
        Board board = new Board();
        board.setTitle(title);
        board.setContent(content);
        board.setMember(member);
        boardRepository.save(board);

        String storedName = null;
        try {
            if (file != null && !file.isEmpty()) {
                storedName = fileStorage.savePdf(file);          // %PDF- 확인 후 UUID 이름으로 저장
                BoardFile bf = new BoardFile();
                bf.setBoard(board);
                bf.setOriginalName(file.getOriginalFilename() == null ? "첨부.pdf" : file.getOriginalFilename());
                bf.setStoredName(storedName);
                bf.setSize(file.getSize());
                boardFileRepository.save(bf);
            }
        } catch (RuntimeException e) {
            if (storedName != null) fileStorage.delete(storedName);  // DB 롤백 시 디스크 파일도 정리
            throw e;
        }
        // 커밋이 끝나면 BoardIndexListener 가 색인 (첨부가 있으면 /index/file)
        eventPublisher.publishEvent(BoardIndexEvent.upsert(board.getId()));
        return board.getId();
    }

    // [RAG 10장] 첨부 파일 조회 (보기용)
    @Transactional(readOnly = true)
    public BoardFile getFile(Long fileId) {
        return boardFileRepository.findById(fileId)
                .orElseThrow(() -> new IllegalArgumentException("첨부 파일이 없습니다: " + fileId));
    }


    // 로그인 사용자 == 작성자 확인
    private void checkWriter(Member writer) {
        if (!writer.getEmail().equals(SecurityUtil.currentEmail())) {
            throw new IllegalArgumentException("작성자만 수정/삭제할 수 있습니다.");
        }
    }

    // Entity -> Dto
    private BoardResDto toDto(Board board) {
        BoardResDto dto = new BoardResDto();
        dto.setBoardId(board.getId());
        dto.setTitle(board.getTitle());
        dto.setContent(board.getContent());
        dto.setEmail(board.getMember().getEmail());
        dto.setName(board.getMember().getName());
        dto.setRegDate(board.getRegTime());
        dto.setIndexStatus(board.getIndexStatus());
        dto.setIndexError(board.getIndexError());
        return dto;
    }

}

