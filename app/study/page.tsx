
import { GapFinder } from "@/components/gap-finder";
import { AppSidebar } from "@/components/app-sidebar";

export default function StudyPage() {
  return (
    <main className="min-h-screen bg-[#091820] text-white">
      <div className="flex min-h-screen">
        <AppSidebar />

        <section className="min-w-0 flex-1">
          <GapFinder />
        </section>
      </div>
    </main>
  );
}
