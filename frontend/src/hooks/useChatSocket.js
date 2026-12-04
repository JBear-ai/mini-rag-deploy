import { useEffect, useRef, useState } from "react";
import { WS_URL } from "../api/AxiosInstance";

// [9장] 채팅방 WebSocket 연결·수신·전송·종료를 담은 커스텀 훅
// 사용: const { messages, send, exit } = useChatSocket(roomId, sender);
const useChatSocket = (roomId, sender) => {
  const [messages, setMessages] = useState([]);
  const ws = useRef(null); // WebSocket 객체 (리렌더링돼도 유지)

  useEffect(() => {
    const socket = new WebSocket(WS_URL);
    ws.current = socket;

    socket.onopen = () => {
      socket.send(JSON.stringify({ type: "ENTER", roomId, sender, message: "" }));
    };
    socket.onmessage = (e) => {
      setMessages((prev) => [...prev, JSON.parse(e.data)]);
    };
    socket.onclose = (e) => console.log("WebSocket 종료:", e.code);

    // 화면을 떠나면 연결 종료 (StrictMode 에서 연결 중에 닫히면 onopen 이 실행되지 않아 ENTER 중복 없음)
    return () => socket.close();
  }, [roomId, sender]);

  const isOpen = () => ws.current?.readyState === WebSocket.OPEN;

  // 메시지 전송: 연결이 안 돼 있으면 false
  const send = (message) => {
    if (!isOpen()) return false;
    ws.current.send(JSON.stringify({ type: "TALK", roomId, sender, message }));
    return true;
  };

  // 퇴장 메시지(CLOSE) 전송
  const exit = () => {
    if (isOpen()) ws.current.send(JSON.stringify({ type: "CLOSE", roomId, sender }));
  };

  return { messages, send, exit };
};

export default useChatSocket;
