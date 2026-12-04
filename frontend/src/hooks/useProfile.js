"use client";

import { useEffect, useState } from "react";
import { profileApi } from "@/lib/profile.api";
import { useUserStore } from "@/store/userStore";
import {
  calculateProfileCompleteness,
  validateAvatarFile,
  validateResumePdf,
} from "@/utils/validators";
import { isDemoMode } from "@/lib/demo-data";

export function useProfile() {
  const { user, updateProfileState, setDemoUser } = useUserStore();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const completeness = calculateProfileCompleteness(user);
  const hasResume = Boolean(user?.resume?.fileName || user?.resume?.url);

  useEffect(() => {
    if (isDemoMode()) {
      setDemoUser();
      setLoading(false);
      return undefined;
    }
    let active = true;
    profileApi
      .getProfile()
      .then((response) => {
        if (active && response?.user) updateProfileState(response.user);
      })
      .catch((err) => {
        if (active) setError(err?.message || "Unable to load your profile.");
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [setDemoUser, updateProfileState]);

  const saveProfile = async (payload) => {
    setSaving(true);
    setError(null);
    if (isDemoMode()) {
      updateProfileState(payload);
      setSaving(false);
      return { ok: true };
    }
    try {
      const updated = await profileApi.updateProfile(payload);
      updateProfileState(updated?.user || payload);
      return { ok: true, user: updated?.user };
    } catch (err) {
      const msg = err?.message || "Failed to save profile to database.";
      setError(msg);
      return { ok: false, error: msg };
    } finally {
      setSaving(false);
    }
  };

  const uploadResume = async (file) => {
    const check = await validateResumePdf(file);
    if (!check.valid) {
      setError(check.error);
      return { ok: false, error: check.error };
    }
    setSaving(true);
    setError(null);
    if (isDemoMode()) {
      updateProfileState({
        resume: {
          fileName: file.name,
          size: file.size,
          url: URL.createObjectURL(file),
          uploadedAt: new Date().toISOString(),
        },
      });
      setSaving(false);
      return { ok: true };
    }
    try {
      const response = await profileApi.uploadResume(file);
      updateProfileState({
        resume: response?.resume,
        profileCompleted: response?.profileCompleted,
      });
      return { ok: true };
    } catch (err) {
      const msg = err?.message || "Failed to upload resume.";
      setError(msg);
      return { ok: false, error: msg };
    } finally {
      setSaving(false);
    }
  };

  const deleteResume = async () => {
    setError(null);
    if (isDemoMode()) {
      updateProfileState({ resume: null });
      return;
    }
    try {
      await profileApi.deleteResume();
      updateProfileState({ resume: null, profileCompleted: false });
    } catch (err) {
      setError(err?.message || "Failed to delete resume.");
    }
  };

  const uploadAvatar = async (file) => {
    const check = validateAvatarFile(file);
    if (!check.valid) {
      setError(check.error);
      return { ok: false, error: check.error };
    }
    setError(null);
    if (isDemoMode()) {
      updateProfileState({ avatarUrl: URL.createObjectURL(file) });
      return { ok: true };
    }
    try {
      const response = await profileApi.uploadAvatar(file);
      updateProfileState({ avatarUrl: response?.avatarUrl });
      return { ok: true };
    } catch (err) {
      const msg = err?.message || "Failed to upload avatar.";
      setError(msg);
      return { ok: false, error: msg };
    }
  };

  return {
    profile: user,
    loading,
    completeness,
    hasResume,
    saving,
    error,
    saveProfile,
    uploadResume,
    deleteResume,
    uploadAvatar,
  };
}
