export class ApiError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}
export const errorText = (error: unknown) => error instanceof ApiError ? error.message : "ارتباط برقرار نشد. اینترنت خود را بررسی و دوباره تلاش کنید.";

export async function request<T = {ok: true}>(path: string, data?: Record<string, unknown> | FormData): Promise<T> {
  const body = data instanceof FormData ? data : data ? JSON.stringify(data) : undefined;
  const response = await fetch(path, {
    method: body ? "POST" : "GET", credentials: "same-origin", cache: "no-store",
    headers: { "X-Classic-Request": "1", ...(typeof body === "string" ? {"Content-Type": "application/json"} : {}) }, body,
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) throw new ApiError(result?.error || "مشکلی پیش آمد. لطفاً دوباره تلاش کنید.", response.status);
  return result;
}
