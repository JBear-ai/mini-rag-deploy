import { useState } from 'react';

const usePdfFile = (maxMb = 10) => {
  const [file, setFile] = useState(null);
  const [error, setError] = useState(null);

  const onChange = (e) => {
    const f = e.target.files?.[0] ?? null;
    setError("");
    setFile(null);
    if (!f) return;
    if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) {
      setError("PDF 파일만 첨부할 수 있습니다.");
    } else if (f.size > maxMb * 1024 * 1024) {
      setError(`PDF 는 ${maxMb}MB 까지 첨부할 수 있습니다.`);
    } else {
      setFile(f); // 최종 확인(진짜 PDF 인지)은 서버가 파일 내용으로 다시 함
    }
  }
  return { file, error, onChange };
};

export default usePdfFile;