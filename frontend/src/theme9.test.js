import { render, screen, act, renderHook, waitFor } from "@testing-library/react";
import { ThemeProvider, useTheme } from "./context/ThemeContext";
import useFetch from "./hooks/useFetch";
import useDebounce from "./hooks/useDebounce";

beforeAll(() => { window.matchMedia = () => ({ matches: false }); });
beforeEach(() => localStorage.clear());

const Toggle = () => {
  const { mode, toggleTheme } = useTheme();
  return <button onClick={toggleTheme}>{mode}</button>;
};

test("ThemeProvider: 토글하면 data-theme 과 localStorage 가 바뀐다", () => {
  render(<ThemeProvider><Toggle /></ThemeProvider>);
  expect(screen.getByRole("button")).toHaveTextContent("light");
  expect(document.documentElement.dataset.theme).toBe("light");
  act(() => screen.getByRole("button").click());
  expect(screen.getByRole("button")).toHaveTextContent("dark");
  expect(document.documentElement.dataset.theme).toBe("dark");
  expect(localStorage.getItem("theme")).toBe("dark");
});

test("ThemeProvider: 저장된 값이 있으면 그 값으로 시작", () => {
  localStorage.setItem("theme", "dark");
  render(<ThemeProvider><Toggle /></ThemeProvider>);
  expect(screen.getByRole("button")).toHaveTextContent("dark");
});

test("useTheme: Provider 밖에서 쓰면 오류", () => {
  jest.spyOn(console, "error").mockImplementation(() => {});
  expect(() => render(<Toggle />)).toThrow("ThemeProvider");
});

test("useFetch: loading → data, reload", async () => {
  let n = 0;
  const fetcher = jest.fn(() => Promise.resolve({ data: [++n] }));
  const { result } = renderHook(() => useFetch(fetcher, [], []));
  expect(result.current.loading).toBe(true);
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(result.current.data).toEqual([1]);
  await act(() => result.current.reload());
  expect(result.current.data).toEqual([2]);
});

test("useFetch: 실패하면 error", async () => {
  jest.spyOn(console, "error").mockImplementation(() => {});
  const { result } = renderHook(() => useFetch(() => Promise.reject(new Error("x")), []));
  await waitFor(() => expect(result.current.error).toBeTruthy());
});

test("useDebounce: 멈춘 뒤에만 값이 바뀜", () => {
  jest.useFakeTimers();
  const { result, rerender } = renderHook(({ v }) => useDebounce(v, 500), { initialProps: { v: "a" } });
  rerender({ v: "ab" });
  act(() => jest.advanceTimersByTime(300));
  expect(result.current).toBe("a");
  rerender({ v: "abc" });
  act(() => jest.advanceTimersByTime(499));
  expect(result.current).toBe("a");
  act(() => jest.advanceTimersByTime(1));
  expect(result.current).toBe("abc");
  jest.useRealTimers();
});
