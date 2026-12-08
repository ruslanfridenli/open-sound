import { BadgeCheck, ShieldCheck } from "lucide-react";
import type { LicenseKind } from "@/types/music";

export function LicenseBadge({ kind, label }: { kind: LicenseKind; label: string }) {
  const isPublicDomain = kind === "public-domain";
  return (
    <span className={`license-badge ${isPublicDomain ? "license-public" : kind === "cc" ? "license-cc" : "license-unknown"}`} title={label}>
      {isPublicDomain ? <ShieldCheck size={12} /> : kind === "cc" ? <BadgeCheck size={12} /> : <BadgeCheck size={12} />}
      {label}
    </span>
  );
}
