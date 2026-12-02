
"use client";

import { useEffect, useState } from "react";
import { AppSidebar } from "@/components/app-sidebar";

type Profile = {
  name: string;
  email: string;
  course: string;
  institution: string;
  goal: string;
};

const DEFAULT_PROFILE: Profile = {
  name: "Student",
  email: "",
  course: "Computer Science",
  institution: "",
  goal: "Improve my subject knowledge and master difficult topics",
};

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("gapfinder-user-profile");
    if (stored) {
      try {
        setProfile({ ...DEFAULT_PROFILE, ...JSON.parse(stored) });
      } catch {
        localStorage.removeItem("gapfinder-user-profile");
      }
    }
  }, []);

  function updateField(field: keyof Profile, value: string) {
    setProfile((current) => ({ ...current, [field]: value }));
    setSaved(false);
  }

  function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    localStorage.setItem("gapfinder-user-profile", JSON.stringify(profile));
    setSaved(true);
  }

  return (
    <main className="min-h-screen bg-[#091820] text-white">
      <div className="flex min-h-screen">
        <AppSidebar />

        <section className="min-w-0 flex-1 p-6 md:p-10">
          <div className="mx-auto max-w-5xl">
            <div className="mb-8">
              <p className="text-sm font-medium text-emerald-400">
                ACCOUNT SETTINGS
              </p>
              <h1 className="mt-2 text-3xl font-bold">My Profile</h1>
              <p className="mt-2 text-sm text-slate-400">
                Manage your personal information and learning preferences.
              </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
              <div className="h-fit rounded-2xl border border-white/10 bg-[#102A35] p-6">
                <div className="mx-auto grid h-24 w-24 place-items-center rounded-full border-4 border-emerald-400/20 bg-emerald-500/15 text-3xl font-bold text-emerald-300">
                  {profile.name.trim().charAt(0).toUpperCase() || "S"}
                </div>

                <h2 className="mt-4 text-center text-xl font-semibold">
                  {profile.name || "Your Name"}
                </h2>
                <p className="mt-1 break-all text-center text-sm text-slate-400">
                  {profile.email || "Add your email address"}
                </p>

                <div className="mt-6 border-t border-white/10 pt-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Learning profile
                  </p>
                  <p className="mt-3 text-sm text-slate-300">
                    {profile.course || "Course not specified"}
                  </p>
                  <p className="mt-2 text-sm text-slate-400">
                    {profile.institution || "Institution not specified"}
                  </p>
                </div>

                <div className="mt-5 rounded-xl bg-emerald-500/10 p-4">
                  <p className="text-sm font-medium text-emerald-300">
                    Keep learning!
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-400">
                    Track your progress, identify knowledge gaps, and improve
                    your understanding with GapFinder AI.
                  </p>
                </div>
              </div>

              <form
                onSubmit={saveProfile}
                className="rounded-2xl border border-white/10 bg-[#102A35] p-6 md:p-8"
              >
                <div className="mb-7">
                  <h2 className="text-xl font-semibold">
                    Personal Information
                  </h2>
                  <p className="mt-1 text-sm text-slate-400">
                    Update the information associated with your learning
                    profile.
                  </p>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm text-slate-300">
                      Full Name
                    </label>
                    <input
                      value={profile.name}
                      onChange={(e) => updateField("name", e.target.value)}
                      placeholder="Enter your name"
                      className="w-full rounded-xl border border-white/10 bg-[#193C45] px-4 py-3 text-sm outline-none placeholder:text-slate-500 focus:border-emerald-400"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm text-slate-300">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={profile.email}
                      onChange={(e) => updateField("email", e.target.value)}
                      placeholder="Enter your email"
                      className="w-full rounded-xl border border-white/10 bg-[#193C45] px-4 py-3 text-sm outline-none placeholder:text-slate-500 focus:border-emerald-400"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm text-slate-300">
                      Course / Department
                    </label>
                    <input
                      value={profile.course}
                      onChange={(e) => updateField("course", e.target.value)}
                      placeholder="e.g. Computer Science"
                      className="w-full rounded-xl border border-white/10 bg-[#193C45] px-4 py-3 text-sm outline-none placeholder:text-slate-500 focus:border-emerald-400"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm text-slate-300">
                      Institution
                    </label>
                    <input
                      value={profile.institution}
                      onChange={(e) =>
                        updateField("institution", e.target.value)
                      }
                      placeholder="Enter your college or institution"
                      className="w-full rounded-xl border border-white/10 bg-[#193C45] px-4 py-3 text-sm outline-none placeholder:text-slate-500 focus:border-emerald-400"
                    />
                  </div>
                </div>

                <div className="mt-6">
                  <label className="mb-2 block text-sm text-slate-300">
                    Learning Goal
                  </label>
                  <textarea
                    rows={4}
                    value={profile.goal}
                    onChange={(e) => updateField("goal", e.target.value)}
                    placeholder="What do you want to achieve?"
                    className="w-full resize-y rounded-xl border border-white/10 bg-[#193C45] px-4 py-3 text-sm outline-none placeholder:text-slate-500 focus:border-emerald-400"
                  />
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-white/10 pt-6">
                  <button
                    type="submit"
                    className="rounded-xl bg-emerald-500 px-6 py-3 text-sm font-semibold text-[#071820] transition hover:bg-emerald-400"
                  >
                    Save Changes
                  </button>

                  {saved && (
                    <span className="text-sm text-emerald-400">
                      Profile saved successfully!
                    </span>
                  )}
                </div>
              </form>
            </div>

            <div className="mt-6 rounded-2xl border border-white/10 bg-[#102A35] p-6">
              <h2 className="font-semibold">Privacy & Data</h2>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                Your profile information is currently stored in this browser's
                local storage. It is not connected to an authentication system
                or cloud database.
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
