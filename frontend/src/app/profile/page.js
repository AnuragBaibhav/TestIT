"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Navbar from "@/components/layout/Navbar";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Chip from "@/components/ui/Chip";
import ProgressBar from "@/components/ui/ProgressBar";
import AvatarUploader from "@/components/profile/AvatarUploader";
import ResumeUploader from "@/components/profile/ResumeUploader";
import ProfessionalLinks from "@/components/profile/ProfessionalLinks";
import { useProfile } from "@/hooks/useProfile";
import { calculateProfileCompleteness } from "@/utils/validators";

const EMPTY_PROFILE = {
  name: "",
  headline: "",
  bio: "",
  skills: [],
  avatarUrl: "",
  resume: null,
  links: {
    linkedin: "",
    github: "",
    portfolio: "",
    leetcode: "",
  },
};

export default function ProfilePage() {
  const {
    profile: storedProfile,
    loading,
    saving,
    error,
    saveProfile,
    uploadResume,
    deleteResume,
    uploadAvatar,
  } = useProfile();

  const [form, setForm] = useState(EMPTY_PROFILE);
  const [skillInput, setSkillInput] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (storedProfile) {
      setForm({
        name: storedProfile.name || "",
        headline: storedProfile.headline || "",
        bio: storedProfile.bio || "",
        skills: Array.isArray(storedProfile.skills) ? storedProfile.skills : [],
        avatarUrl: storedProfile.avatarUrl || "",
        resume: storedProfile.resume || null,
        links: {
          linkedin: storedProfile.links?.linkedin || "",
          github: storedProfile.links?.github || "",
          portfolio: storedProfile.links?.portfolio || "",
          leetcode: storedProfile.links?.leetcode || "",
        },
      });
    }
  }, [storedProfile]);

  const percentage = calculateProfileCompleteness(form);

  const update = (key, value) => {
    setStatusMessage("");
    setForm((current) => ({ ...current, [key]: value }));
  };

  const addSkill = () => {
    const val = skillInput.trim();
    if (!val || form.skills.includes(val)) return;
    update("skills", [...form.skills, val]);
    setSkillInput("");
  };

  const removeSkill = (skill) => {
    update(
      "skills",
      form.skills.filter((s) => s !== skill),
    );
  };

  const save = async (event) => {
    event.preventDefault();
    setFormError("");
    setStatusMessage("");
    const result = await saveProfile({
      name: form.name.trim(),
      headline: form.headline.trim(),
      bio: form.bio.trim(),
      skills: form.skills,
      links: form.links,
    });
    if (result.ok) {
      setStatusMessage("Profile saved to database.");
    } else {
      setFormError(result.error || "Unable to save profile.");
    }
  };

  return (
    <>
      <Navbar />
      <main className="max-w-[900px] mx-auto px-6 py-10">
        <Link href="/dashboard" className="font-bold underline">
          ← Dashboard
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-4 mt-6">
          <div>
            <p className="font-bold text-sky uppercase text-sm">
              Test Taker Profile
            </p>
            <h1 className="font-bold text-4xl mt-2">Make your profile complete.</h1>
          </div>
          <span className="text-sm font-bold">{percentage}% complete</span>
        </div>

        <Card className="mt-8 space-y-6">
          {loading && <p className="text-mid">Loading your profile from database...</p>}
          <ProgressBar value={percentage} />

          <AvatarUploader
            name={form.name || "User"}
            avatarUrl={form.avatarUrl}
            onUpload={uploadAvatar}
          />

          <form onSubmit={save} className="space-y-5">
            <div className="grid md:grid-cols-2 gap-4">
              <Input
                label="Full name"
                value={form.name}
                onChange={(e) => update("name", e.target.value)}
                required
              />
              <Input
                label="Headline"
                placeholder="e.g. Full-Stack Engineer"
                value={form.headline}
                onChange={(e) => update("headline", e.target.value)}
                required
              />
            </div>

            <label className="block space-y-1.5">
              <span className="text-sm font-semibold">Bio</span>
              <textarea
                className="w-full p-3 bg-paper border-2 border-ink rounded-md"
                rows="3"
                maxLength="300"
                placeholder="Tell examiners about your engineering background..."
                value={form.bio}
                onChange={(e) => update("bio", e.target.value)}
              />
            </label>

            <div>
              <p className="text-sm font-semibold mb-2">Skills</p>
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addSkill();
                    }
                  }}
                  placeholder="Add skill (e.g. TypeScript, MongoDB)..."
                  className="input flex-1"
                />
                <Button type="button" variant="secondary" onClick={addSkill}>
                  Add
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {form.skills.length > 0 ? (
                  form.skills.map((skill) => (
                    <Chip key={skill} onRemove={() => removeSkill(skill)}>
                      {skill}
                    </Chip>
                  ))
                ) : (
                  <p className="text-xs text-mid">No skills added yet.</p>
                )}
              </div>
            </div>

            <ProfessionalLinks
              links={form.links}
              onChange={(nextLinks) => update("links", nextLinks)}
            />

            <ResumeUploader
              resume={form.resume}
              onUpload={uploadResume}
              onDelete={deleteResume}
            />

            {(formError || error) && (
              <p className="text-sm font-bold text-coral">{formError || error}</p>
            )}

            <div className="flex items-center gap-4 pt-2">
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save profile"}
              </Button>
              {statusMessage && (
                <span className="text-sm font-bold text-mint">{statusMessage}</span>
              )}
            </div>
          </form>
        </Card>
      </main>
    </>
  );
}
