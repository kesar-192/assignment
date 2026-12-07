"use client";
import { useRouter } from "next/navigation";
import Logo from "@/components/Logo";
import ProfileEditor from "@/components/ProfileEditor";

export default function Onboarding() {
  const router = useRouter();
  return (
    <div className="backdrop min-h-screen px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 flex justify-center"><Logo href="/onboarding" /></div>
        <h1 className="mb-2 text-center text-4xl font-medium">Tell us about you</h1>
        <p className="mb-8 text-center text-ink/70">Kindred uses this to rank people by what you have in common.</p>
        <ProfileEditor saveLabel="Save and see my people" onSaved={() => { router.push("/people"); router.refresh(); }} />
      </div>
    </div>
  );
}
