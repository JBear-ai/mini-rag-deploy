import { useEffect, useState } from "react";

// [9장] 값이 delay(ms) 동안 바뀌지 않을 때만 새 값을 돌려줌 (입력이 멈췄을 때만 서버 요청)
const useDebounce = (value, delay = 500) => {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer); // 그 사이 다시 입력하면 이전 타이머 취소
  }, [value, delay]);

  return debounced;
};

export default useDebounce;
