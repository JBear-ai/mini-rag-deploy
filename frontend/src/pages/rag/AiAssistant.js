import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import styled from "styled-components";
import AxiosApi from "../../api/AxiosApi";
import AnswerView from "./AnswerView";

const Container = styled.div`
  max-width: 760px;
  margin: 0 auto;
  padding: 24px 16px;
  display: flex;
  flex-direction: column;
  gap: 16px;
`;
const Form = styled.form`
  display: flex;
  gap: 8px;
`;
const Input = styled.input`
  flex: 1;
  padding: 10px 12px;
  border: 1px solid var(--border-strong);
  border-radius: 8px;
  font-size: 15px;
`;
const Select = styled.select`
  padding: 0 10px;
  border: 1px solid var(--border-strong);
  border-radius: 8px;
`;
const AskBtn = styled.button`
  padding: 0 18px;
  border: none;
  border-radius: 8px;
  background: ${(p) => (p.disabled ? "var(--accent-disabled)" : "var(--accent)")};
  color: white;
  font-weight: 600;
  cursor: ${(p) => (p.disabled ? "default" : "pointer")};
`;

const AiAssistant = () => {
  const nav = useNavigate();
  const [question, setQuestion] = useState("");
  const [scope, setScope] = useState("all"); // all | mine
  const [results, setResults] = useState([]); // 최근 질문이 위로
  const [loading, setLoading] = useState(false);

  // 홈 화면에서 /ai?q=질문 으로 들어오면 그 질문을 바로 보냄
  const [searchParams, setSearchParams] = useSearchParams();
  const autoAsked = useRef(false); // 개발 모드(StrictMode)에서 effect 가 두 번 실행돼도 한 번만 질문
  useEffect(() => {
    const q = searchParams.get("q");
    if (q && !autoAsked.current) {
      autoAsked.current = true;
      setSearchParams({}, { replace: true }); // 새로고침해도 다시 보내지 않도록 주소에서 지움
      ask(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onAsk = (e) => {
    e.preventDefault();
    ask(question);
  };

  // 기존 onAsk 의 본문을 ask(q) 로 옮기고 question → q 로 바꿈
  const ask = async (q) => {
    if (!q.trim() || loading) return;
    setLoading(true);
    try {
      const { data } = await AxiosApi.ragChat(q, scope);
      setResults((prev) => [{ question: q, result: data }, ...prev]);
      setQuestion("");
    } catch (err) {
      alert(err.response?.data?.message ?? "질문 처리 중 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container>
      <h2 style={{ margin: 0 }}>게시판 AI 도우미</h2>
      <Form onSubmit={onAsk}>
        <Input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="게시판에 대해 물어보세요 (예: 스터디 모임은 언제 하나요?)"
          maxLength={500}
        />
        <Select value={scope} onChange={(e) => setScope(e.target.value)}>
          <option value="all">전체 글</option>
          <option value="mine">내 글만</option>
        </Select>
        <AskBtn type="submit" disabled={loading || !question.trim()}>
          {loading ? "찾는 중..." : "질문"}
        </AskBtn>
      </Form>
      {results.map((r, i) => (
        <AnswerView
          key={i}
          question={r.question}
          result={r.result}
          onOpenBoard={(id) => nav(`/board/${id}`)} // 기존 게시글 상세로 이동
        />
      ))}
    </Container>
  );
};

export default AiAssistant;
