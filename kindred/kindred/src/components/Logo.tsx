import Link from "next/link";

export default function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 font-serif text-xl font-semibold">
      <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
        <circle cx="9" cy="13" r="7" fill="none" stroke="#2142E0" strokeWidth="2.2" />
        <circle cx="17" cy="13" r="7" fill="none" stroke="#2142E0" strokeWidth="2.2" opacity=".55" />
      </svg>
      Kindred
    </Link>
  );
}
