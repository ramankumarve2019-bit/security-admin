"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api-client";

export function ContractAgreementActions({ contractId, hasAgreement, canUpdate }: { contractId: string; hasAgreement: boolean; canUpdate: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  async function upload(file?: File) {
    if (!file) return;
    setUploading(true); setError("");
    try {
      const form = new FormData(); form.set("file", file);
      await apiRequest(`/contracts/${contractId}/agreement`, { method: "POST", body: form });
      router.refresh();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Agreement upload failed"); }
    finally { setUploading(false); if (input.current) input.current.value = ""; }
  }
  return <div className="flex flex-wrap items-center gap-3">
    {hasAgreement && <><a className="text-xs font-medium text-blue-700 hover:underline" href={`/api/v1/contracts/${contractId}/agreement`} target="_blank" rel="noreferrer">View agreement</a><a className="text-xs font-medium text-blue-700 hover:underline" href={`/api/v1/contracts/${contractId}/agreement?download=1`}>Download</a></>}
    {canUpdate && <><input ref={input} className="sr-only" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" aria-label="Choose contract agreement" onChange={(event) => void upload(event.target.files?.[0])} /><button type="button" disabled={uploading} className="text-xs font-medium text-blue-700 hover:underline disabled:opacity-50" onClick={() => input.current?.click()}>{uploading ? "Uploading…" : hasAgreement ? "Replace agreement" : "Upload agreement"}</button></>}
    {!hasAgreement && !canUpdate && <span className="text-xs text-slate-400">No agreement attached</span>}
    {error && <span role="alert" className="basis-full text-xs text-red-700">{error}</span>}
  </div>;
}
