"use client";

import { usePathname } from "next/navigation";
import Sidebar from "@/components/layout/Sidebar";

export default function RecruiterLayout({ children }) {
  const pathname = usePathname();
  const isLiveConsole = pathname?.startsWith("/recruiter/sessions/");

  if (isLiveConsole) {
    return <div className="min-h-screen bg-fog">{children}</div>;
  }

  return (
    <div className="min-h-screen flex bg-dot-grid">
      <Sidebar variant="recruiter" />
      <main className="flex-1 max-w-[1200px] mx-auto p-6 lg:p-8 w-full">
        {children}
      </main>
    </div>
  );
}
