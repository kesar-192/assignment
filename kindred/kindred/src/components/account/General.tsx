"use client";
import { useState } from "react";
import { signOut } from "next-auth/react";
import { Card, Section, Switch, call, useNote } from "./ui";
import type { SectionProps } from "./types";

const CATS: [string, string][] = [["alumni", "Alumni"], ["civic", "Civic"], ["cultural", "Cultural"], ["faith", "Faith"]];

export default function General({ acct, reload }: SectionProps) {
  const u = acct.user;
  const [displayName, setDisplayName] = useState(u.displayName ?? "");
  const [orgName, setOrgName] = useState(u.orgName ?? "");
  const id = useNote(), aff = useNote();
  const [cat, setCat] = useState("alumni");
  const [group, setGroup] = useState("");

  async function saveIdentity() {
    const r = await call("/api/account", "PATCH", { displayName, orgName });
    r.ok ? id.say("Saved. New drafts will use these.") : id.say(r.data.error, true); reload();
  }
  async function toggle(v: boolean) { await call("/api/account", "PATCH", { affinityEnabled: v }); reload(); }
  async function addGroup() {
    if (!group.trim()) return;
    const r = await call("/api/account/groups", "POST", { name: group, category: cat });
    if (r.ok) { setGroup(""); aff.say("Added. Rankings and drafts now use it."); } else aff.say(r.data.error, true);
    reload();
  }

  return (
    <Section id="general" title="General" intro="How you appear in outreach, how you sign in, and the optional groups that can improve your matches.">
      <Card title="Outreach identity">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="dn">Display name</label>
            <input id="dn" className="input" maxLength={60} placeholder={u.name ?? "Your name"} value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
            <p className="muted mt-1.5">Used for the automatic sign-off, e.g. “Best, {(displayName || u.name || "Name").split(" ")[0]}”.</p>
          </div>
          <div>
            <label className="label" htmlFor="org">Short school / org name</label>
            <input id="org" className="input" maxLength={40} placeholder="e.g. Ramanujan College" value={orgName} onChange={(e) => setOrgName(e.target.value)} />
            <p className="muted mt-1.5">Added to subject lines and available in templates as <code>{"{{senderOrg}}"}</code>.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3"><button className="btn-primary" onClick={saveIdentity}>Save identity</button>{id.el}</div>
      </Card>

      <Card title="Sign-in">
        <ul className="space-y-2 text-sm">
          <li className="flex items-center justify-between gap-3"><span>Email</span><span className="text-ink/70">{u.email}</span></li>
          <li className="flex items-center justify-between gap-3"><span>Google</span><span className={`chip ${u.provider === "google" ? "" : "opacity-60"}`}>{u.provider === "google" ? "Connected" : "Not used"}</span></li>
          <li className="flex items-center justify-between gap-3"><span>Password</span><span className={`chip ${u.hasPassword ? "" : "opacity-60"}`}>{u.hasPassword ? "Set" : "Not set"}</span></li>
        </ul>
        <div className="flex flex-wrap items-center gap-3 border-t border-periwinkle-100 pt-4">
          <button className="btn-ghost" onClick={() => signOut({ callbackUrl: "/" })}>Sign out of this browser</button>
          <p className="muted">Only this browser is signed out. Your other devices stay signed in.</p>
        </div>
      </Card>

      <Card title="Group matching (optional)">
        <div className="flex items-start justify-between gap-4">
          <p className="max-w-xl text-sm text-ink/80">Add faith, civic, alumni or cultural groups so Kindred can rank people you share a group with and mention it in AI-drafted emails. These are personal details: they stay off by default, are used only for your own matching and drafts, and are included in your data export.</p>
          <Switch checked={u.affinityEnabled} onChange={toggle} label="Use groups for matching and drafts" />
        </div>
        {u.affinityEnabled ? (
          <>
            <div className="flex flex-wrap gap-2">
              <select aria-label="Group category" className="input w-auto" value={cat} onChange={(e) => setCat(e.target.value)}>{CATS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
              <input aria-label="Group name" className="input min-w-[12rem] flex-1" placeholder="e.g. IIT Delhi Alumni Association" value={group} maxLength={80} onChange={(e) => setGroup(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addGroup()} />
              <button className="btn-ghost" onClick={addGroup}>Add group</button>
            </div>
            <ul className="flex flex-wrap gap-2">
              {acct.groups.map((g) => (
                <li key={g.id} className="chip gap-2">{g.name}<span className="text-ink/40">· {g.category}</span>
                  <button aria-label={`Remove ${g.name}`} className="text-ink/50 hover:text-red-600" onClick={async () => { await call(`/api/account/groups?id=${g.id}`, "DELETE"); reload(); }}>×</button>
                </li>
              ))}
              {!acct.groups.length && <li className="muted">No groups yet.</li>}
            </ul>
            {aff.el}
          </>
        ) : acct.groups.length > 0 && (
          <p className="muted">{acct.groups.length} saved group{acct.groups.length > 1 ? "s are" : " is"} paused and not used anywhere. <button className="font-medium text-red-600 underline" onClick={async () => { await call("/api/account/groups", "DELETE"); reload(); }}>Delete them</button></p>
        )}
      </Card>
    </Section>
  );
}
