import { api } from "./api";
import { ENDPOINTS } from "@/constants/routes";

export async function fetchLiveKitConnection(sessionId) {
  const data = await api.post(ENDPOINTS.SESSIONS.LIVEKIT_TOKEN(sessionId));
  return {
    token: data.token,
    serverUrl: data.serverUrl || process.env.NEXT_PUBLIC_LIVEKIT_URL,
  };
}