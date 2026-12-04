"use client";

import Input from "@/components/ui/Input";
import { validateProfessionalLink } from "@/utils/validators";

const LINK_FIELDS = ["linkedin", "github", "portfolio", "leetcode"];

export default function ProfessionalLinks({ links = {}, onChange }) {
  return (
    <div className="space-y-3">
      <h3 className="font-bold text-lg">Professional links</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {LINK_FIELDS.map((key) => {
          const value = links[key] || "";
          const check = validateProfessionalLink(key, value);
          return (
            <Input
              key={key}
              label={key}
              value={value}
              success={check.valid}
              onChange={(event) =>
                onChange({ ...links, [key]: event.target.value })
              }
            />
          );
        })}
      </div>
    </div>
  );
}
