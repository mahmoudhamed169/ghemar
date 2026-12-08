import { clientFetch } from "./client-fetch";

/** a failed call, carrying the backend's own message when it sent one */
export class AdminApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "AdminApiError";
  }
}

type Params = Record<string, string | number | boolean | null | undefined>;

function toQuery(params?: Params) {
  const query = new URLSearchParams();
  Object.entries(params ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") query.set(key, String(value));
  });
  const text = query.toString();
  return text ? `?${text}` : "";
}

async function parse<T>(res: Response): Promise<T> {
  const json = await res.json().catch(() => null);
  if (!res.ok || json?.success === false) {
    throw new AdminApiError(json?.message || `Request failed: ${res.status}`, res.status);
  }
  return json as T;
}

/** GET /api/admin/<path> through the dashboard's proxy (see app/api/admin/[...path]) */
export async function adminGet<T>(path: string, params?: Params): Promise<T> {
  return parse<T>(await clientFetch(`/api/admin/${path}${toQuery(params)}`));
}

export async function adminPut<T>(path: string, body: unknown): Promise<T> {
  return parse<T>(
    await clientFetch(`/api/admin/${path}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}
