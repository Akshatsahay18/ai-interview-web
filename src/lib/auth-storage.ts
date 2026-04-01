/** Client-only hints so we don't flash login before the InsForge SDK finishes refresh. Not a security boundary. */

export const AUTH_STORAGE_OK = "insforge_auth_ok";
export const AUTH_STORAGE_USER_ID = "insforge_user_id";

export function persistAuthHint(userId: string) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(AUTH_STORAGE_OK, "1");
    localStorage.setItem(AUTH_STORAGE_USER_ID, userId);
  } catch {
    /* ignore quota / private mode */
  }
}

export function clearAuthHint() {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(AUTH_STORAGE_OK);
    localStorage.removeItem(AUTH_STORAGE_USER_ID);
  } catch {
    /* ignore */
  }
}

export function hasAuthHint(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(AUTH_STORAGE_OK) === "1";
  } catch {
    return false;
  }
}
