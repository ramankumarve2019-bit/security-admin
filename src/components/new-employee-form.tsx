"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";

export function NewEmployeeForm({ clients }: { clients: { id: string; companyName: string }[] }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const body = Object.fromEntries(form.entries());
    body.email = String(body.email ?? "");
    body.pinCode = String(body.pinCode ?? "");
    const experienceYears = body.experienceYears ? Number(body.experienceYears) : undefined;
    const payload = { ...body, experienceYears };

    const response = await fetch("/api/v1/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const result = await response.json();
    if (!response.ok) {
      setError(result.error?.message ?? "Could not create employee");
      setSaving(false);
      return;
    }

    router.push("/admin/employees");
    router.refresh();
  }

  const fieldClass = "mt-2 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100";

  return (
    <div>
      <Link href="/admin/employees" className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900">
        <ArrowLeft className="size-4" /> Personnel
      </Link>
      <PageHeader title="Add security personnel" description="Create a database-backed employee record" />

      <form onSubmit={submit} className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
        {error && <div role="alert" className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="text-sm font-medium">Employee ID<input name="employeeCode" className={fieldClass} placeholder="SEC-0019" /></label>
          <label className="text-sm font-medium">Full name *<input name="fullName" required className={fieldClass} /></label>
          <label className="text-sm font-medium">Father/guardian name<input name="fatherName" className={fieldClass} /></label>
          <label className="text-sm font-medium">Date of birth<input name="dateOfBirth" type="date" className={fieldClass} /></label>
          <label className="text-sm font-medium">Gender<select name="gender" className={fieldClass}><option value="">Select</option><option>MALE</option><option>FEMALE</option><option>OTHER</option></select></label>
          <label className="text-sm font-medium">Mobile number *<input name="mobileNumber" required className={fieldClass} /></label>
          <label className="text-sm font-medium">Alternate number<input name="alternateNumber" className={fieldClass} /></label>
          <label className="text-sm font-medium">Email<input name="email" type="email" className={fieldClass} /></label>
          <label className="text-sm font-medium sm:col-span-2">Address<textarea name="address" className="mt-2 min-h-20 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label>
          <label className="text-sm font-medium">City<input name="city" className={fieldClass} /></label>
          <label className="text-sm font-medium">State<input name="state" className={fieldClass} /></label>
          <label className="text-sm font-medium">PIN code<input name="pinCode" inputMode="numeric" maxLength={6} className={fieldClass} /></label>
          <label className="text-sm font-medium">Joining date<input name="joiningDate" type="date" className={fieldClass} /></label>
          <label className="text-sm font-medium">Employment type<select name="employmentType" required className={fieldClass}><option value="FULL_TIME">Full time</option><option value="PART_TIME">Part time</option><option value="CONTRACT">Contract</option><option value="TEMPORARY">Temporary</option><option value="INTERN">Intern</option></select></label>
          <label className="text-sm font-medium">Experience (years)<input name="experienceYears" type="number" min="0" step="0.5" className={fieldClass} /></label>
          <label className="text-sm font-medium">Designation *<input name="designation" required className={fieldClass} /></label>
          <label className="text-sm font-medium">Client (company, optional)<select name="clientId" defaultValue="" className={fieldClass}><option value="">No client linked</option>{clients.map(client => <option key={client.id} value={client.id}>{client.companyName}</option>)}</select></label>
          <label className="text-sm font-medium">Status<select name="status" className={fieldClass}><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option><option value="SUSPENDED">Suspended</option></select></label>
          <label className="text-sm font-medium sm:col-span-2">Notes<textarea name="notes" className="mt-2 min-h-24 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <Button asChild variant="outline"><Link href="/admin/employees">Cancel</Link></Button>
          <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Create personnel"}</Button>
        </div>
      </form>
    </div>
  );
}
