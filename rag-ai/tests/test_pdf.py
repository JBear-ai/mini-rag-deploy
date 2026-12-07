# tests/test_pdf.py — pip install reportlab 후 pytest -v
import io
import os

os.environ.setdefault("SERVICE_TOKEN", "test-token")
os.environ["RAG_ENGINE"] = "stub"

import pytest
from fastapi.testclient import TestClient
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.cidfonts import UnicodeCIDFont
from reportlab.pdfgen import canvas

from app import app
from pdf_reader import PdfError, read_pdf_pages

pdfmetrics.registerFont(UnicodeCIDFont("HYSMyeongJo-Medium"))
HEADERS = {"X-Service-Token": os.environ["SERVICE_TOKEN"]}


def make_pdf(pages: list[str]) -> bytes:
    """쪽마다 글자를 쓴 PDF. 빈 문자열이면 글자 없는 쪽(스캔본 흉내)."""
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    for text in pages:
        c.setFont("HYSMyeongJo-Medium", 12)
        for i, line in enumerate(text.split("\n")):
            c.drawString(60, 780 - i * 18, line)
        c.showPage()
    c.save()
    return buf.getvalue()


SYLLABUS = make_pdf([
    "AI 서비스 개발 과정 강의 계획서\n1주차: 파이썬 기초와 개발 환경",
    "5주차: RAG 와 벡터 검색\n중간 프로젝트 발표는 12월 18일 오후 2시, 501호에서 합니다.",
])


def test_read_pages_korean():
    pages = read_pdf_pages(SYLLABUS)
    assert [n for n, _ in pages] == [1, 2]
    assert "501호" in pages[1][1]


@pytest.mark.parametrize("data, msg", [
    (b"hello", "PDF 파일이 아닙니다"),
    (make_pdf(["", ""]), "스캔본"),
    (make_pdf(["가나다라마바사아자차카타파하 쪽"] * 3), "2쪽까지"),
])
def test_bad_pdfs(data, msg):
    with pytest.raises(PdfError, match=msg):
        read_pdf_pages(data, max_pages=2)


@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c


def test_spring_style_multipart_and_query(client):
    """Spring MultipartBodyBuilder 와 같은 모양: meta 파트에 Content-Type: application/json, 한글 fileName"""
    meta = '{"boardId": 32, "title": "계획서", "content": "", "author": "강사", "email": "t@test.com"}'
    r = client.post("/index/file", headers=HEADERS, files={
        "meta": (None, meta, "application/json"),
        "fileName": (None, "강의 계획서.pdf"),
        "file": ("3f2a-uuid.pdf", SYLLABUS, "application/pdf"),
    })
    assert r.status_code == 200 and r.json()["chunks"] >= 2

    r = client.post("/query", headers=HEADERS,
                    json={"question": "중간 프로젝트 발표 언제 어디서 해?", "boardIds": [32]})
    top = r.json()["sources"][0]
    assert top["page"] == 2 and top["fileName"] == "강의 계획서.pdf"


def test_index_file_rejects_scanned_pdf(client):
    r = client.post("/index/file", headers=HEADERS, data={"meta": '{"boardId": 31, "title": "t"}'},
                    files={"file": ("s.pdf", make_pdf(["", ""]), "application/pdf")})
    assert r.status_code == 422 and "스캔본" in r.json()["detail"]


def test_index_file_requires_token(client):
    r = client.post("/index/file", data={"meta": "{}"}, files={"file": ("a.pdf", SYLLABUS)})
    assert r.status_code == 401