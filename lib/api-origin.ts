export const API_ORIGIN = "https://esurvey-backend.onrender.com";

export function apiUrl(path: string) {
  return `${API_ORIGIN}/api/v1/${path.replace(/^\//, "")}`;
}
