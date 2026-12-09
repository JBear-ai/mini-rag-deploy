# scripts/make_sample_pdf.py — python scripts/make_sample_pdf.py → sample/강의계획서.pdf, sample/스캔본.pdf, sample/가짜.pdf
# (pip install reportlab 필요. 한글은 reportlab 내장 글꼴 HYSMyeongJo-Medium)
from pathlib import Path

from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.cidfonts import UnicodeCIDFont
from reportlab.pdfgen import canvas

pdfmetrics.registerFont(UnicodeCIDFont("HYSMyeongJo-Medium"))
OUT = Path("sample")
OUT.mkdir(exist_ok=True)

PAGES = [
    ["AI 서비스 개발 과정 강의 계획서", "1주차: 파이썬 기초와 개발 환경", "2주차: 데이터베이스와 Spring Boot"],
    ["3주차: React 와 화면 설계", "4주차: LLM 과 프롬프트"],
    ["5주차: RAG 와 벡터 검색", "중간 프로젝트 발표는 12월 18일 오후 2시, 501호에서 합니다.",
     "발표 자료는 전날 자정까지 게시판에 올려 주세요."],
]


def write(path: Path, pages: list[list[str]]):
    c = canvas.Canvas(str(path), pagesize=A4)
    for lines in pages:
        c.setFont("HYSMyeongJo-Medium", 13)
        for i, line in enumerate(lines):
            c.drawString(60, 780 - i * 22, line)
        c.showPage()
    c.save()
    print("만듦:", path)


write(OUT / "강의계획서.pdf", PAGES)
write(OUT / "스캔본.pdf", [[], []])   # 글자 없는 PDF (스캔본 흉내) → 색인 실패 사유 확인용
(OUT / "가짜.pdf").write_text("이 파일은 확장자만 pdf 인 텍스트 파일입니다.", encoding="utf-8")  # PDF 아님 → 업로드 거부 확인용
print("만듦:", OUT / "가짜.pdf")
