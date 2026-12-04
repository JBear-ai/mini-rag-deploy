import { useCallback, useEffect, useState } from "react";

// [9장] 서버에서 데이터를 불러오는 반복 코드(로딩·오류·데이터)를 한곳에 모은 커스텀 훅
// 사용: const { data, loading, error, reload } = useFetch(() => AxiosApi.boardList(), []);
//   fetcher : axios 응답(Promise)을 돌려주는 함수
//   deps    : 이 값이 바뀌면 다시 불러옴 (예: [boardId])
//   initial : 불러오기 전 data 값 (목록이면 [])
const useFetch = (fetcher, deps = [], initial = null) => {
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(fetcher, deps); // deps 가 바뀔 때만 새 함수

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await run();
      setData(res.data);
    } catch (err) {
      console.error(err);
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [run]);

  useEffect(() => {
    let ignore = false; // 화면을 떠났거나 deps 가 바뀐 뒤 도착한 응답은 버림
    setLoading(true);
    setError(null);
    run()
      .then((res) => !ignore && setData(res.data))
      .catch((err) => {
        console.error(err);
        if (!ignore) setError(err);
      })
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, [run]);

  return { data, loading, error, reload, setData };
};

export default useFetch;
