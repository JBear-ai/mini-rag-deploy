import re
from io import BytesIO
from pypdf import PdfReader

class PdfError(ValueError):
    """색인할 수 없는 PDF. 메시지는 그대로 게시글의 '색인 실패 사유'로 보인다."""

def _clean(text: str) -> str:
    # 줄 끝 공백 정리, 빈 줄은 최대 1줄로 (청크 분할이 \n\n 을 문단 경계로 씀)
    text = re.sub(r"[ \t]+\n", "\n", text)
    return re.sub(r"\n{3,}", "\n\n", text).strip()

def read_pdf_pages(data: bytes, max_pages: int = 30) -> list[tuple[int, str]]:
    """[(쪽 번호, 텍스트), ...] — 텍스트가 없는 쪽은 뺀다."""
    if not data.startswith(b"%PDF-"):                 # 확장자가 아니라 파일 내용으로 확인
        raise PdfError("PDF 파일이 아닙니다.")
    try:
        reader = PdfReader(BytesIO(data))
        if reader.is_encrypted:
            raise PdfError("암호가 걸린 PDF 는 색인할 수 없습니다.")
        total = len(reader.pages)
        if total > max_pages:
            raise PdfError(f"PDF 는 {max_pages}쪽까지 색인합니다. (현재 {total}쪽)")
        pages = [(i, _clean(p.extract_text() or "")) for i, p in enumerate(reader.pages, start=1)]
    except PdfError:
        raise
    except Exception as e:                            # 손상된 파일 등 pypdf 오류
        raise PdfError(f"PDF 를 읽을 수 없습니다: {type(e).__name__}") from e

    pages = [(n, t) for n, t in pages if t]
    if sum(len(t) for _, t in pages) < 20:            # 글자가 거의 없음 = 스캔한 이미지 PDF
        raise PdfError("텍스트가 없는 PDF(스캔본)는 색인할 수 없습니다. 텍스트가 있는 PDF 를 올려 주세요.")
    return pages