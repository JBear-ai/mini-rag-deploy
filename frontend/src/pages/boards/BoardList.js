import { useNavigate } from "react-router-dom";
import styled from "styled-components";
import AxiosApi from "../../api/AxiosApi";
import BoardItem from "../../components/board/BoardItem";
import useFetch from "../../hooks/useFetch";

const Container = styled.div`
  max-width: 720px;
  margin: 0 auto;
  padding: 24px 20px;
`;

// 제목과 글쓰기 버튼을 한 줄에 배치
const Top = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
`;

const Title = styled.h1`
  margin: 0;
  font-size: 24px;
`;

const WriteBtn = styled.button`
  padding: 10px 18px;
  color: white;
  background-color: var(--primary);
  font-size: 14px;
  font-weight: 700;
  border: none;
  border-radius: 18px;
  cursor: pointer;

  &:active {
    background-color: var(--primary-active);
  }
`;

const List = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const Empty = styled.p`
  text-align: center;
  color: var(--text-2);
`;

const BoardList = () => {
  const nav = useNavigate();
  // [9장] 목록 조회: 로딩·오류·데이터를 useFetch 가 관리
  const { data: boards, loading, error } = useFetch(() => AxiosApi.boardList(), [], []);

  // 게시글 상세 페이지로 이동
  const handleItemClick = (boardId) => {
    nav(`/board/${boardId}`);
  };

  return (
    <Container>
      <Top>
        <Title>게시판</Title>
        <WriteBtn onClick={() => nav("/board/write")}>글쓰기</WriteBtn>
      </Top>
      {loading ? (
        <Empty>불러오는 중...</Empty>
      ) : error ? (
        <Empty>게시글 목록을 불러오지 못했습니다.</Empty>
      ) : boards.length === 0 ? (
        <Empty>등록된 게시글이 없습니다.</Empty>
      ) : (
        <List>
          {boards.map((board) => (
            <BoardItem
              key={board.boardId}
              board={board}
              onClick={handleItemClick}
            />
          ))}
        </List>
      )}
    </Container>
  );
};

export default BoardList;
