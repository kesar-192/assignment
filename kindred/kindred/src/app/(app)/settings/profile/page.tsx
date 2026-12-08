import ProfileEditor from "@/components/ProfileEditor";
import PageHeader from "@/components/PageHeader";
export default function Page() {
  return (<div className="mx-auto max-w-2xl"><PageHeader eyebrow="Settings" title="Your profile" description="Your résumé and targets drive how founders are ranked for you." /><ProfileEditor saveLabel="Save changes" /></div>);
}
