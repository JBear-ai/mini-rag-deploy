package com.human.mini_prj.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "board_file")
@Getter
@Setter
public class BoardFile {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "file_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "board_id", nullable = false)
    private Board board;

    @Column(nullable = false, length = 255)
    private String originalName;   // 사용자가 올린 파일 이름 (화면 표시·다운로드용)

    @Column(nullable = false, length = 100, unique = true)
    private String storedName;     // 서버에 저장한 이름 (UUID.pdf) — 같은 이름·경로 조작 방지

    private long size;             // 바이트

    private LocalDateTime regTime;

    @PrePersist
    public void prePersist() {
        this.regTime = LocalDateTime.now();
    }

}