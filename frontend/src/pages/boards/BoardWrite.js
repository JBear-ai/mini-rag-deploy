import { useState } from "react";
import { useNavigate } from "react-router-dom";
import styled from "styled-components";
import AxiosApi from "../../api/AxiosApi";
import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import usePdfFile from "../../hooks/usePdfFile";

const Container = styled.div`
  max-width: 720px;
  margin: 0 auto;
  padding: 24px 20px;
`;

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const Title = styled.h1`
  margin: 0 0 8px;
  font-size: 24px;
`;

// 공통 Input과 같은 느낌의 여러 줄 입력창
const TextArea = styled.textarea`
  width: 100%;
  box-sizing: border-box;
  min-height: 300px;
  padding: 1em;
  font-size: 15px;
  font-family: inherit;
  border: 1px solid var(--border-strong);
  border-radius: 18px;
  outline: none;
  resize: vertical;

  &:focus {
    border-color: var(--primary);
  }
`;

const BtnRow = styled.div`
  display: flex;
  gap: 10px;
`;

const CancelBtn = styled.button`
  width: 100%;
  height: 50px;
  color: white;
  background-color: var(--muted-btn);
  font-size: 15px;
  font-weight: 700;
  border: none;
  border-radius: 18px;
  cursor: pointer;
`;

const FileRow = styled.label`
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 13px;
  color: var(--text-2);

  small {
    color: var(--danger);
  }
`;


const BoardWrite = () => {
  const [title, setTitle] = useState(""); // 제목
  const [content, setContent] = useState(""); // 내용
  const nav = useNavigate(); // 페이지 이동
  const pdf = usePdfFile(10);


  // 제목, 내용 모두 입력돼야 등록 버튼 활성화
  const isValid = title.trim() !== "" && (content.trim() !== "" || !!pdf.file) && !pdf.error;

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!isValid) return;

    // 로그인할 때 저장해 둔 이메일을 작성자로 사용
    const email = localStorage.getItem("email");
    if (!email) {
      alert("로그인이 필요합니다.");
      nav("/");
      return;
    }

    if (pdf.file) {
      try {
        await AxiosApi.boardWriteWithFile(title, content, pdf.file);
        alert("게시글이 등록되었습니다. PDF 색인이 끝나면 '검색 가능'으로 바뀝니다.");
        nav("/board", { replace: true });
      } catch (err) {
        alert(err.response?.data?.message ?? "게시글 등록에 실패했습니다.");
      }
      return; // 첨부가 있으면 여기서 끝 (아래 일반 글쓰기까지 가면 글이 두 개 등록됨)
    }

    try {
      const res = await AxiosApi.boardWrite(title, content);
      console.log(res.data);
      if (res.data) {
        alert("게시글이 등록되었습니다.");
        nav("/board", { replace: true }); // 뒤로가기로 작성 화면에 다시 오지 않도록
      } else {
        alert("게시글 등록에 실패했습니다.");
      }
    } catch (err) {
      console.log(err);
      alert("서버와 통신 중 오류가 발생했습니다.");
    }
  };

  return (
    <Container>
      <Form onSubmit={onSubmit}>
        <Title>글쓰기</Title>
        <Input
          value={title}
          placeholder="제목을 입력하세요"
          onChange={(e) => setTitle(e.target.value)}
        />
        <TextArea
          value={content}
          placeholder="내용을 입력하세요"
          onChange={(e) => setContent(e.target.value)}
        />
        <FileRow>
          PDF 첨부 (선택, 10MB · 30쪽까지 · 텍스트가 있는 PDF)
          <input type="file" accept="application/pdf,.pdf" onChange={pdf.onChange} />
          {pdf.error && <small>{pdf.error}</small>}
        </FileRow>
        <BtnRow>
          <CancelBtn type="button" onClick={() => nav(-1)}>
            취소
          </CancelBtn>
          <Button type="submit" enabled={isValid}>
            등록
          </Button>
        </BtnRow>
      </Form>
    </Container>
  );
};

export default BoardWrite;
