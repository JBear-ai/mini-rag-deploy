import { NavLink, Navigate, Outlet } from "react-router-dom";
import styled from "styled-components";
import MENUS from "../components/layout/menu";
import { useTheme } from "../context/ThemeContext";
import useAuth from "../hooks/useAuth";

const Container = styled.div`
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: var(--bg);
`;

// 스크롤해도 위에 붙어 있는 헤더
const Header = styled.header`
  position: sticky;
  top: 0;
  z-index: 10;
  background-color: var(--surface);
  border-bottom: 1px solid var(--border);
`;

const HeaderInner = styled.div`
  max-width: 960px;
  height: 60px;
  margin: 0 auto;
  padding: 0 20px;
  display: flex;
  align-items: center;
  gap: 24px;

  /* 좁은 화면: 1줄 = 로고 + 로그아웃, 2줄 = 메뉴 */
  @media (max-width: 640px) {
    height: auto;
    padding: 10px 16px 8px;
    flex-wrap: wrap;
    gap: 8px 12px;
  }
`;

const Logo = styled(NavLink)`
  font-size: 18px;
  font-weight: 800;
  color: var(--text);
  text-decoration: none;
  white-space: nowrap;

  span {
    color: var(--primary);
  }
`;

// 메뉴가 많아지거나 화면이 좁으면 가로로 스크롤
const Nav = styled.nav`
  flex: 1;
  display: flex;
  gap: 4px;
  overflow-x: auto;

  @media (max-width: 640px) {
    order: 3; /* 로고·로그아웃 아래 줄로 */
    flex-basis: 100%;
  }
`;

// NavLink 는 현재 주소와 맞으면 class="active" 를 붙여 줌
const MenuLink = styled(NavLink)`
  padding: 8px 14px;
  border-radius: 99px;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-2);
  text-decoration: none;
  white-space: nowrap;

  &:hover {
    background-color: var(--surface-2);
  }
  &.active {
    color: var(--surface); /* 반전: 라이트=흰 글자/검은 배경, 다크=어두운 글자/밝은 배경 */
    background-color: var(--text);
  }
`;

const User = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;
  color: var(--text-2);
  white-space: nowrap;
  margin-left: auto;

  @media (max-width: 640px) {
    .email {
      display: none; /* 좁은 화면에서는 이메일 숨김 */
    }
  }
`;

const LogoutBtn = styled.button`
  padding: 6px 12px;
  font-size: 13px;
  color: var(--text);
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-radius: 99px;
  cursor: pointer;

  &:hover {
    background-color: var(--surface-2);
  }
`;

// [9장] 테마 전환 버튼
const ThemeBtn = styled.button`
  width: 34px;
  height: 34px;
  font-size: 16px;
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-radius: 50%;
  cursor: pointer;

  &:hover {
    background-color: var(--surface-2);
  }
`;

const Main = styled.main`
  flex: 1;
`;

const Footer = styled.footer`
  padding: 16px;
  text-align: center;
  font-size: 12px;
  color: var(--text-3);
`;

const Layout = () => {
  const { email, isLogin, logout } = useAuth(); // [9장] 로그인 정보는 커스텀 훅에서
  const { mode, toggleTheme } = useTheme(); // [9장] 테마는 Context 에서

  // 로그인하지 않았으면 Layout 안의 화면(홈·게시판·채팅·AI)에 들어갈 수 없음
  if (!isLogin) {
    return <Navigate to="/" replace />;
  }

  return (
    <Container>
      <Header>
        <HeaderInner>
          <Logo to="/home">
            mini<span>·</span>prj
          </Logo>
          <Nav>
            <MenuLink to="/home">홈</MenuLink>
            {MENUS.map((m) => (
              <MenuLink key={m.to} to={m.to}>
                {m.icon} {m.label}
              </MenuLink>
            ))}
          </Nav>
          <User>
            <span className="email">{email}</span>
            <ThemeBtn
              type="button"
              onClick={toggleTheme}
              title={mode === "light" ? "다크 모드로" : "라이트 모드로"}
            >
              {mode === "light" ? "🌙" : "☀️"}
            </ThemeBtn>
            <LogoutBtn type="button" onClick={logout}>
              로그아웃
            </LogoutBtn>
          </User>
        </HeaderInner>
      </Header>
      <Main>
        <Outlet />
      </Main>
      <Footer>
        mini-prj · 게시판 AI 도우미 (Spring Boot · FastAPI · LangGraph · React)
      </Footer>
    </Container>
  );
};

export default Layout;
