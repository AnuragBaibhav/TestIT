import { api } from "./api";
import { ENDPOINTS } from "@/constants/routes";

export const profileApi = {
  getProfile: () => api.get(ENDPOINTS.PROFILE.BASE),
  updateProfile: (payload) => api.put(ENDPOINTS.PROFILE.BASE, payload),
  uploadResume: (file) => {
    const formData = new FormData();
    formData.append("resume", file);
    return api.post(ENDPOINTS.PROFILE.RESUME, formData);
  },
  deleteResume: () => api.delete(ENDPOINTS.PROFILE.RESUME),
  uploadAvatar: (file) => {
    const formData = new FormData();
    formData.append("avatar", file);
    return api.post(ENDPOINTS.PROFILE.AVATAR, formData);
  },
};
