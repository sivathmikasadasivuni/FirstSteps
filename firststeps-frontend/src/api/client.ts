import type { AnalyzeResponse, Pack, Product } from "../types";

export const API_BASE: string = (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8001").replace(/\/$/, "");
const V1 = `${API_BASE}/api/v1`;

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    throw new ApiError(0, "Cannot reach the server. Check that the backend is running and the API address is correct.");
  }
  if (!res.ok) {
    let detail = "";
    try {
      const body = await res.json();
      detail = typeof body.detail === "string" ? body.detail : JSON.stringify(body.detail ?? body);
    } catch {
      /* ignore */
    }
    throw new ApiError(res.status, detail || res.statusText);
  }
  return res.json() as Promise<T>;
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export const mediaUrl = (url: string) => new URL(url, API_BASE).toString();

export function friendlyError(err: unknown): string {
  if (!(err instanceof ApiError)) return err instanceof Error ? err.message : "Something went wrong.";
  const d = err.message;
  switch (err.status) {
    case 0:
      return d;
    case 400:
      return d;
    case 401:
      return "The Claude API key was rejected. Ask your administrator to check ANTHROPIC_API_KEY on the backend.";
    case 503:
      return "The Claude API key is not set up on the server. Add ANTHROPIC_API_KEY to the backend .env file and restart it.";
    case 413:
      return "A file is too large (or too many files were sent). Keep each file under 30 MB and send at most 10 files.";
    case 415:
      return "One of the files is not a supported type. Use PDF, images, DOCX, XLSX, CSV, TXT, PPTX or ZIP. Convert old .doc/.xls files first.";
    case 422:
      return /no readable/i.test(d)
        ? "No readable content was found in the uploaded files. Try a clearer file or a different format."
        : d || "The file could not be read.";
    case 429:
      return "The Claude API usage limit was reached. Please wait a moment and try again.";
    case 502:
      return `Claude could not complete the analysis. ${d}`;
    case 404:
      return "That item was not found. It may have been removed.";
    default:
      return d || "Something went wrong.";
  }
}

export const analyze = (files: File[]) => {
  const body = new FormData();
  files.forEach((f) => body.append("files", f));
  return request<AnalyzeResponse>(`${V1}/tech-packs/analyze`, { method: "POST", body });
};

export const getPack = (id: string) => request<Pack>(`${V1}/pack-configurations/${encodeURIComponent(id)}`);
export const getPackProducts = (id: string) =>
  request<Product[]>(`${V1}/pack-configurations/${encodeURIComponent(id)}/products`);

export const patchPack = (id: string, values: Record<string, unknown>, updated_by: string) =>
  request<{ pack_configuration: Pack }>(
    `${V1}/pack-configurations/${encodeURIComponent(id)}`,
    json("PATCH", { values, updated_by })
  ).then((r) => r.pack_configuration);

export const patchProduct = (id: string, values: Record<string, unknown>, updated_by: string) =>
  request<{ product_identification: Product }>(
    `${V1}/product-identifications/${encodeURIComponent(id)}`,
    json("PATCH", { values, updated_by })
  ).then((r) => r.product_identification);

export const confirmPack = (id: string, confirmed_by: string) =>
  request<{ pack_configuration: Pack }>(
    `${V1}/pack-configurations/${encodeURIComponent(id)}/confirm`,
    json("POST", { confirmed_by })
  ).then((r) => r.pack_configuration);

export const confirmProduct = (id: string, confirmed_by: string) =>
  request<{ product_identification: Product }>(
    `${V1}/product-identifications/${encodeURIComponent(id)}/confirm`,
    json("POST", { confirmed_by })
  ).then((r) => r.product_identification);

export const getPackTypes = () =>
  request<{ pack_types: string[] }>(`${V1}/metadata/pack-types`).then((r) => r.pack_types);
export const getCategories = () =>
  request<{ product_categories: string[] }>(`${V1}/metadata/product-categories`).then((r) => r.product_categories);
