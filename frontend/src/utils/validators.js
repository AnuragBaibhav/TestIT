const URL_PATTERNS = {
  linkedin: /^https?:\/\/(www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+\/?$/i,
  github: /^https?:\/\/(www\.)?github\.com\/[a-zA-Z0-9_-]+\/?$/i,
  leetcode: /^https?:\/\/(www\.)?leetcode\.com\/(u\/)?[a-zA-Z0-9_-]+\/?$/i,
  portfolio: /^https?:\/\/([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(\/.*)?$/i,
};

export function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());
}

export function validatePassword(password) {
  return !password || password.length < 8
    ? "Password must be at least 8 characters."
    : null;
}

export function validateProfessionalLink(type, value) {
  if (!value || !value.trim()) return { valid: false, empty: true };
  const normalized = value.trim().startsWith("http")
    ? value.trim()
    : `https://${value.trim()}`;
  return {
    valid: (URL_PATTERNS[type] || URL_PATTERNS.portfolio).test(normalized),
    normalized,
    empty: false,
  };
}

export function sanitizeText(input, maxLength = 1000) {
  return typeof input === "string"
    ? input.replace(/[<>]/g, "").slice(0, maxLength)
    : "";
}

export async function validateResumePdf(file) {
  if (!file) return { valid: false, error: "No file selected." };
  if (file.size > 5 * 1024 * 1024)
    return { valid: false, error: "File exceeds the 5 MB limit." };
  if (
    file.type !== "application/pdf" ||
    !file.name.toLowerCase().endsWith(".pdf")
  ) {
    return { valid: false, error: "PDF files only (max 5 MB)." };
  }
  const header = new TextDecoder().decode(await file.slice(0, 5).arrayBuffer());
  return header === "%PDF-"
    ? { valid: true }
    : { valid: false, error: "The file is not a valid PDF." };
}

export function validateAvatarFile(file) {
  if (!file) return { valid: false, error: "No file selected." };
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type))
    return { valid: false, error: "PNG, JPG, or WEBP images only." };
  return file.size <= 2 * 1024 * 1024
    ? { valid: true }
    : { valid: false, error: "Avatar must be 2 MB or smaller." };
}

export function calculateProfileCompleteness(user) {
  if (!user) return 0;
  const checks = [
    user.name,
    user.headline,
    user.bio,
    user.skills?.length,
    user.resume?.fileName,
    user.links?.linkedin,
    user.links?.github,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

export function parseRoomCodeInput(rawInput) {
  const trimmed = String(rawInput || "").trim();
  if (!trimmed) return "";

  try {
    if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
      const url = new URL(trimmed);
      const parts = url.pathname.split("/").filter(Boolean);
      const interviewIdx = parts.indexOf("interview");
      const sessionsIdx = parts.indexOf("sessions");
      if (interviewIdx >= 0 && parts[interviewIdx + 1]) {
        return parts[interviewIdx + 1].trim();
      }
      if (sessionsIdx >= 0 && parts[sessionsIdx + 1]) {
        return parts[sessionsIdx + 1].trim();
      }
      return parts[parts.length - 1] || "";
    }
  } catch {
    return "";
  }

  // Handle pasted relative path like /interview/room_abc/check-in
  if (trimmed.includes("/")) {
    const parts = trimmed.split("/").filter(Boolean);
    const interviewIdx = parts.indexOf("interview");
    const sessionsIdx = parts.indexOf("sessions");
    if (interviewIdx >= 0 && parts[interviewIdx + 1]) return parts[interviewIdx + 1].trim();
    if (sessionsIdx >= 0 && parts[sessionsIdx + 1]) return parts[sessionsIdx + 1].trim();
    return parts[parts.length - 1] || "";
  }

  return trimmed;
}

