import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import styled from "styled-components";
import AxiosApi from "../../api/AxiosApi";
import Button from "../../components/common/Button";
import useFetch from "../../hooks/useFetch";

const Container = styled.div`
  max-width: 720px;
  margin: 0 auto;
  padding: 24px 20px;
`;

const Card = styled.article`
  padding: 24px;
  margin-bottom: 16px;
  background-color: var(--surface);
  border-radius: 12px;
  box-shadow: 0 1px 4px var(--shadow);
`;

const Title = styled.h1`
  margin: 0 0 8px;
  font-size: 24px;
`;

const Meta = styled.div`
  display: flex;
  justify-content: space-between;
  padding-bottom: 16px;
  margin-bottom: 16px;
  border-bottom: 1px solid var(--border-soft);
  font-size: 13px;
  color: var(--text-2);
`;

// 줄바꿈(\n)을 그대로 보여주기 위해 pre-wrap 사용
const Content = styled.p`
  margin: 0;
  min-height: 200px;
  line-height: 1.6;
  white-space: pre-wrap;
`;

/* ---------- 댓글 영역 ---------- */
const CommentHeading = styled.h3`
  margin: 0 0 12px;
  font-size: 16px;

  span {
    color: var(--primary);
  }
`;

const CommentForm = styled.form`
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 16px;
`;

const TextArea = styled.textarea`
  width: 100%;
  box-sizing: border-box;
  min-height: 80px;
  padding: 1em;
  font-size: 14px;
  font-family: inherit;
  border: 1px solid var(--border-strong);
  border-radius: 18px;
  outline: none;
  resize: vertical;

  &:focus {
    border-color: var(--primary);
  }
`;

const CommentList = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
`;

const CommentItem = styled.li`
  padding: 12px 0;
  border-bottom: 1px solid var(--border-soft);

  &:last-child {
    border-bottom: none;
  }
`;

const CommentMeta = styled.div`
  display: flex;
  justify-content: space-between;
  margin-bottom: 6px;
  font-size: 13px;
  color: var(--text-2);

  b {
    margin-right: 8px;
    color: var(--text);
  }
`;

const CommentText = styled.p`
  margin: 0;
  line-height: 1.5;
  white-space: pre-wrap;
`;

const DeleteBtn = styled.button`
  padding: 0;
  font-size: 13px;
  color: var(--danger);
  background: none;
  border: none;
  cursor: pointer;
`;

const Empty = styled.p`
  margin: 0;
  text-align: center;
  font-size: 14px;
  color: var(--text-2);
`;

const BackBtn = styled.button`
  padding: 10px 18px;
  background-color: var(--muted-btn);
  color: white;
  font-weight: 700;
  border: none;
  border-radius: 18px;
  cursor: pointer;
`;

// 첨부 파일 링크
const FileLink = styled.a`
  display: inline-block;
  margin-top: 12px;
  padding: 6px 12px;
  font-size: 13px;
  color: var(--link);
  background: var(--surface-2);
  border-radius: 8px;
  text-decoration: none;
`;

const IndexFail = styled.div`
  margin-top: 12px;
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--err-bg);
  color: var(--err-fg);
  font-size: 13px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  button {
    border: none;
    border-radius: 6px;
    padding: 4px 10px;
    background: var(--danger);
    color: white;
    cursor: pointer;
  }
`;

const BoardDetail = () => {
  const { boardId } = useParams(); // 주소의 :boardId 값
  // [9장] 상세·댓글 조회: useFetch 두 번 (boardId 가 바뀌면 다시 조회)
  const { data: board, error: boardError, setData: setBoard } = useFetch(
    () => AxiosApi.boardDetail(boardId), [boardId]);
  const { data: comments, reload: fetchComments } = useFetch(
    () => AxiosApi.commentList(boardId), [boardId], []);
  const [commentText, setCommentText] = useState(""); // 댓글 입력값
  const nav = useNavigate();

  // [RAG] 재색인: 성공하면 상세를 다시 불러와 배지 갱신
  const onReindex = async () => {
    try {
      const res = await AxiosApi.ragReindex(boardId);
      alert(
        res.data === "READY"
          ? "검색 가능 상태가 되었습니다."
          : "아직 색인에 실패했습니다. AI 서비스를 확인하세요.",
      );
      const detail = await AxiosApi.boardDetail(boardId);
      setBoard(detail.data);
    } catch (err) {
      alert(err.response?.data?.message ?? "재색인 요청에 실패했습니다.");
    }
  };

  // 상세 조회 실패(없는 글 등) → 목록으로
  useEffect(() => {
    if (boardError) {
      alert("게시글을 불러오지 못했습니다.");
      nav("/board");
    }
  }, [boardError, nav]);

  // 댓글 등록: POST /comment/write
  const onCommentSubmit = async (e) => {
    e.preventDefault();
    if (commentText.trim() === "") return;

    try {
      const res = await AxiosApi.commentWrite(boardId, commentText);
      if (res.data) {
        setCommentText(""); // 입력창 비우기
        fetchComments(); // 목록 새로고침
      } else {
        alert("댓글 등록에 실패했습니다.");
      }
    } catch (err) {
      console.error(err);
      alert("서버와 통신 중 오류가 발생했습니다.");
    }
  };

  // 댓글 삭제: DELETE /comment/{commentId}
  const onCommentDelete = async (commentId) => {
    if (!window.confirm("댓글을 삭제할까요?")) return;
    try {
      const res = await AxiosApi.commentDelete(commentId);
      if (res.data) fetchComments();
      else alert("댓글 삭제에 실패했습니다.");
    } catch (err) {
      console.error(err);
      alert("서버와 통신 중 오류가 발생했습니다.");
    }
  };

  if (!board) return <Container>불러오는 중...</Container>;

  return (
    <Container>
      {/* 게시글 */}
      <Card>
        <Title>{board.title}</Title>
        <Meta>
          <span>{board.name || board.email}</span>
          <span>{board.regDate?.substring(0, 10)}</span>
        </Meta>
        <Content>{board.content}</Content>
        {board.fileId && (
          <FileLink href={AxiosApi.boardFileUrl(board.fileId)} target="_blank" rel="noreferrer">
            📎 {board.fileName}
          </FileLink>
        )}
        {board.indexStatus === "FAILED" && (
          <IndexFail>
            AI 검색 색인 실패: {board.indexError}
            <button type="button" onClick={onReindex}>
              재색인
            </button>
          </IndexFail>
        )}
      </Card>

      {/* 댓글 */}
      <Card>
        <CommentHeading>
          댓글 <span>{comments.length}</span>
        </CommentHeading>

        <CommentForm onSubmit={onCommentSubmit}>
          <TextArea
            value={commentText}
            placeholder="댓글을 입력하세요"
            onChange={(e) => setCommentText(e.target.value)}
          />
          <Button type="submit" enabled={commentText.trim() !== ""}>
            댓글 등록
          </Button>
        </CommentForm>

        {comments.length === 0 ? (
          <Empty>첫 댓글을 남겨보세요.</Empty>
        ) : (
          <CommentList>
            {comments.map((c) => (
              <CommentItem key={c.commentId}>
                <CommentMeta>
                  <span>
                    <b>{c.name || c.email}</b>
                    {c.regDate?.substring(0, 16).replace("T", " ")}
                  </span>
                  {/* 내 댓글일 때만 삭제 버튼 표시 */}
                  {
                    <DeleteBtn onClick={() => onCommentDelete(c.commentId)}>
                      삭제
                    </DeleteBtn>
                  }
                </CommentMeta>
                <CommentText>{c.content}</CommentText>
              </CommentItem>
            ))}
          </CommentList>
        )}
      </Card>

      <BackBtn onClick={() => nav("/board")}>목록으로</BackBtn>
    </Container>
  );
};

export default BoardDetail;
