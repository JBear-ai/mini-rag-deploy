package com.human.mini_prj.repository;

import com.human.mini_prj.entity.BoardFile;

import java.util.List;
import java.util.Optional;

public interface BoardFileRepository {
    Optional<BoardFile> findFirstByBoardId(Integer boardId);
    List<BoardFile> findAllByBoardId(Integer boardId);  // 게시글 삭제 시 파일까지 지우기
}
