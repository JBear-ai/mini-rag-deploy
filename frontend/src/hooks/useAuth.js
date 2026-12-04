import { useNavigate } from "react-router-dom";
import AxiosApi from "../api/AxiosApi";
import { clearAuth } from "../api/AxiosInstance";

// [9장] 로그인 정보(localStorage)를 읽고 쓰는 코드를 한곳에 모은 커스텀 훅
// 일반 로그인(Login)과 카카오 로그인(KakaoCallback)이 같은 saveLogin 을 씀
const useAuth = () => {
  const nav = useNavigate();
  const email = localStorage.getItem("email");
  const isLogin = !!localStorage.getItem("accessToken");

  // 로그인 성공: 토큰 저장 후 홈으로
  const saveLogin = (tokens, loginEmail) => {
    localStorage.setItem("accessToken", tokens.accessToken);
    localStorage.setItem("refreshToken", tokens.refreshToken);
    localStorage.setItem("email", loginEmail); // 화면 표시용 (카카오는 kakao_회원번호)
    localStorage.setItem("isLogin", "TRUE");
    nav("/home", { replace: true });
  };

  // 로그아웃: 서버의 Refresh Token 삭제 → 저장값 정리 → 로그인 화면
  const logout = async () => {
    try {
      await AxiosApi.memberLogout();
    } catch (e) {
      console.error(e); // 서버 오류여도 화면에서는 로그아웃 처리
    }
    clearAuth();
    nav("/", { replace: true });
  };

  return { email, isLogin, saveLogin, logout };
};

export default useAuth;
