import Sidebar from "@/components/layout/Sidebar";

export default function CandidateLayout({ children }) {
  return (
    <div className="min-h-screen flex bg-fog pb-16 md:pb-0">
      <Sidebar variant="candidate" />
      <main className="flex-1 max-w-[1200px] mx-auto p-6 lg:p-8 w-full">
        {children}
      </main>
    </div>
  );
}
