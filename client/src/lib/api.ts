export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";

export interface ApiError {
  message: string;
  errors?: any[];
}

export async function fetchApi<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const errorData: ApiError = await response.json().catch(() => ({
      message: `HTTP ${response.status}: ${response.statusText}`,
    }));
    throw new Error(errorData.message);
  }

  return response.json();
}

export const api = {
  get: <T>(endpoint: string) => fetchApi<T>(endpoint),
  post: <T>(endpoint: string, data: any) => 
    fetchApi<T>(endpoint, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  put: <T>(endpoint: string, data: any) => 
    fetchApi<T>(endpoint, {
      method: "PUT", 
      body: JSON.stringify(data),
    }),
  delete: <T>(endpoint: string) => 
    fetchApi<T>(endpoint, {
      method: "DELETE",
    }),
};
