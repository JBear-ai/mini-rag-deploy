package com.human.mini_prj.repository;

import com.human.mini_prj.entity.BoardFile;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BoardFileRepository extends JpaRepository<BoardFile, Long> {
    Optional<BoardFile> findFirstByBoardId(Long boardId);
    List<BoardFile> findAllByBoardId(Long boardId);  // 게시글 삭제 시 파일까지 지우기
}

