"use client";

import { useRef } from "react";
import Avatar from "@/components/ui/Avatar";

export default function AvatarUploader({ name, avatarUrl, onUpload }) {
  const inputRef = useRef(null);
  return (
    <div className="flex items-center gap-4">
      <button type="button" onClick={() => inputRef.current?.click()}>
        <Avatar name={name} src={avatarUrl} size="lg" />
      </button>
      <div>
        <p className="font-bold">Profile photo</p>
        <p className="text-xs text-mid">PNG, JPG, or WEBP up to 2 MB</p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={(event) =>
          event.target.files?.[0] && onUpload?.(event.target.files[0])
        }
        className="hidden"
      />
    </div>
  );
}
