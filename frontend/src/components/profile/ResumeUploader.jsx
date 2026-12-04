"use client";

import { useRef } from "react";
import { formatFileSize } from "@/utils/formatters";
import Button from "@/components/ui/Button";

export default function ResumeUploader({ resume, onUpload, onDelete, error }) {
  const fileRef = useRef(null);
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="font-bold text-lg">Resume</label>
        <span className="text-xs font-semibold text-mid">
          PDF only, max 5 MB
        </span>
      </div>
      {resume?.fileName ? (
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-fog border-2 border-ink rounded">
          <div>
            <p className="font-bold text-sm">{resume.fileName}</p>
            <p className="text-xs font-mono text-mid">
              {formatFileSize(resume.size)}
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => fileRef.current?.click()}
            >
              Replace
            </Button>
            <Button variant="danger" size="sm" onClick={onDelete}>
              Delete
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="w-full p-8 border-2 border-dashed border-ink rounded bg-fog text-center"
        >
          <p className="font-bold text-sm">Click to upload your PDF resume</p>
        </button>
      )}
      <input
        ref={fileRef}
        type="file"
        accept="application/pdf"
        onChange={(event) =>
          event.target.files?.[0] && onUpload?.(event.target.files[0])
        }
        className="hidden"
      />
      {error && <p className="text-xs font-bold text-coral">{error}</p>}
    </div>
  );
}
