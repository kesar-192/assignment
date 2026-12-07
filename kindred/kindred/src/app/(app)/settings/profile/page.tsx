import ProfileEditor from "@/components/ProfileEditor";
export default function Page() {
  return (<div className="mx-auto max-w-2xl"><h1 className="mb-6 text-4xl font-medium">Your profile</h1><ProfileEditor saveLabel="Save changes" /></div>);
}
