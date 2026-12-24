"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { StatusBadge } from "@/components/status-badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { PaginationControls, usePaginatedItems } from "@/components/pagination";

type AccessRecord = Record<string, any>;
type AvailableRole = { id: string; name: string };
type AvailablePermission = { id: string; key: string; module: string; action: string; description: string | null };

export function AdminAccessWorkspace({ kind, records, roles = [], permissionOptions = [], canCreate = false, canUpdate = false, canDelete = false }: { kind: "users" | "roles" | "permissions"; records: AccessRecord[]; roles?: AvailableRole[]; permissionOptions?: AvailablePermission[]; canCreate?: boolean; canUpdate?: boolean; canDelete?: boolean }) {
  const [open, setOpen] = useState(false);
  const [activeRole, setActiveRole] = useState<AccessRecord | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [detailsRole, setDetailsRole] = useState<AccessRecord | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [roleViewOpen, setRoleViewOpen] = useState(false);
  const paginated = usePaginatedItems(records);
  const title = kind === "users" ? "Back-office users" : kind === "roles" ? "Roles" : "Permissions";
  return <div className="space-y-6 p-6">
    <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div><h1 className="text-2xl font-semibold text-slate-950">{title}</h1><p className="mt-1 max-w-3xl text-sm text-slate-600">{kind === "users" ? "Administrative accounts for staff who sign in to the back office. These accounts are separate from security personnel employee records." : kind === "roles" ? "Roles group permissions and are assigned to back-office users." : "Permissions define which admin sections and actions a role grants."}</p></div>
      {kind === "users" && canCreate && <Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><Button className="shrink-0">Add back-office user</Button></DialogTrigger><DialogContent><DialogHeader><DialogTitle>Create back-office user</DialogTitle><DialogDescription>Create a sign-in account and assign only the roles this account needs.</DialogDescription></DialogHeader><CreateUserForm roles={roles} onCreated={() => setOpen(false)} /></DialogContent></Dialog>}
      {kind === "roles" && canCreate && <Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><Button className="shrink-0">Add role</Button></DialogTrigger><DialogContent><DialogHeader><DialogTitle>Create role</DialogTitle><DialogDescription>Create a custom role, then choose its permissions.</DialogDescription></DialogHeader><CreateRoleForm onCreated={() => setOpen(false)} /></DialogContent></Dialog>}
      {kind === "permissions" && canCreate && <Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><Button className="shrink-0">Add permission</Button></DialogTrigger><DialogContent><DialogHeader><DialogTitle>Create permission</DialogTitle><DialogDescription>Add an action key that can be assigned to roles.</DialogDescription></DialogHeader><PermissionForm onSaved={() => setOpen(false)} /></DialogContent></Dialog>}
    </header>
    {kind === "users" && <Card><CardHeader><CardTitle>Administrative accounts <span className="text-sm font-normal text-slate-500">({records.length})</span></CardTitle></CardHeader><CardContent className="overflow-x-auto p-0"><table className="w-full text-left text-sm"><thead><tr><Head>Name</Head><Head>Email</Head><Head>Roles</Head><Head>Status</Head><Head>Last sign in</Head></tr></thead><tbody>{paginated.items.map(user => <tr key={user.id}><Cell><span className="font-medium text-slate-900">{user.name}</span><div className="text-xs text-slate-500">Back-office account</div></Cell><Cell>{user.email}</Cell><Cell><div className="flex flex-wrap gap-1.5">{user.userRoles.map((assignment: AccessRecord) => <span key={assignment.role.id} className="rounded-full bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700">{assignment.role.name}</span>)}{!user.userRoles.length && <span className="text-slate-500">No role assigned</span>}</div></Cell><Cell><StatusBadge status={user.status} /></Cell><Cell>{user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString("en-IN") : "Never"}</Cell></tr>)}{!records.length && <Empty colSpan={5} />}</tbody></table></CardContent><PaginationControls page={paginated.page} pageCount={paginated.pageCount} total={paginated.total} onPageChange={paginated.setPage} /></Card>}
    {kind === "roles" && <><div className="grid gap-4 lg:grid-cols-2">{paginated.items.map(role => <Card key={role.id}><CardHeader className="flex-row items-start justify-between space-y-0"><div><CardTitle>{role.name}</CardTitle><p className="mt-1 text-xs text-slate-500">{role.description ?? "No description"}</p></div><StatusBadge status={role.status} /></CardHeader><CardContent><div className="mb-3 text-sm text-slate-600">{role._count.userRoles} back-office user{role._count.userRoles === 1 ? "" : "s"} assigned</div><div className="flex flex-wrap gap-1.5">{role.permissions.slice(0, 14).map((item: AccessRecord) => <span key={item.permission.key} className={`rounded-md px-2 py-1 text-xs ${item.permission.status === "INACTIVE" ? "bg-red-50 text-red-700" : "bg-slate-100 text-slate-600"}`}>{item.permission.key}</span>)}{role.permissions.length > 14 && <span className="px-2 py-1 text-xs text-slate-500">+{role.permissions.length - 14} more</span>}{!role.permissions.length && <span className="text-xs text-slate-500">No permissions assigned</span>}</div><div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3"><Button variant="ghost" size="sm" onClick={() => { setActiveRole(role); setRoleViewOpen(true); }}>View</Button>{canUpdate && <><Button variant="outline" size="sm" onClick={() => { setActiveRole(role); setEditOpen(true); }}>Manage permissions</Button>{!role.isSystem && <Button variant="ghost" size="sm" onClick={() => { setDetailsRole(role); setDetailsOpen(true); }}>Edit details</Button>}</>}{canDelete && role.name !== "Admin" && <DeleteRecordButton endpoint={`roles/${role.id}`} label={role.name} description="This permanently deletes the role and removes its user assignments and role-permission links. Shared permission catalog entries are kept. Users may lose access granted by this role." />}</div>{role.isSystem && <p className="mt-2 text-xs text-slate-500">Built-in role · name and status are fixed</p>}</CardContent></Card>)}{!records.length && <Card><CardContent className="py-10 text-center text-sm text-slate-500">No roles found.</CardContent><PaginationControls page={paginated.page} pageCount={paginated.pageCount} total={paginated.total} onPageChange={paginated.setPage} /></Card>}</div><PaginationControls page={paginated.page} pageCount={paginated.pageCount} total={paginated.total} onPageChange={paginated.setPage} />{activeRole && <RolePermissionDialog role={activeRole} permissions={permissionOptions} open={editOpen} onOpenChange={setEditOpen} />}{activeRole && <Dialog open={roleViewOpen} onOpenChange={setRoleViewOpen}><DialogContent><DialogHeader><DialogTitle>{activeRole.name}</DialogTitle><DialogDescription>{activeRole.description ?? "No description"} · {activeRole._count.userRoles} assigned users · {activeRole.permissions.length} permissions</DialogDescription></DialogHeader><div className="max-h-[55vh] overflow-y-auto"><ul className="space-y-2">{activeRole.permissions.map((item: AccessRecord) => <li key={item.permission.id} className="flex justify-between gap-3 rounded-md border border-slate-100 p-2 text-sm"><span>{item.permission.key}</span><StatusBadge status={item.permission.status ?? "ACTIVE"} /></li>)}</ul></div></DialogContent></Dialog>}{detailsRole && <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}><DialogContent><DialogHeader><DialogTitle>Edit role details</DialogTitle><DialogDescription>Change the role name or description.</DialogDescription></DialogHeader><EditRoleForm role={detailsRole} onSaved={() => setDetailsOpen(false)} /></DialogContent></Dialog>}</>}
    {kind === "permissions" && <Card><CardHeader><CardTitle>Permission catalog <span className="text-sm font-normal text-slate-500">({records.length})</span></CardTitle></CardHeader><CardContent className="space-y-6">{Object.entries(Object.groupBy(paginated.items, item => item.module)).sort(([a], [b]) => a.localeCompare(b)).map(([module, items]) => <section key={module}><h2 className="mb-2 text-sm font-semibold capitalize text-slate-900">{module.replaceAll("-", " ")}</h2><div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{(items ?? []).map(item => <PermissionCard key={item.id} item={item} canUpdate={canUpdate} canDelete={canDelete} />)}</div></section>)}{!records.length && <p className="py-8 text-center text-sm text-slate-500">No permissions have been initialized.</p>}</CardContent><PaginationControls page={paginated.page} pageCount={paginated.pageCount} total={paginated.total} onPageChange={paginated.setPage} /></Card>}
  </div>;
}

function CreateUserForm({ roles, onCreated }: { roles: AvailableRole[]; onCreated: () => void }) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setSaving(true);
    const values = new FormData(event.currentTarget);
    try {
      await apiRequest("users", { method: "POST", json: { name: values.get("name"), email: values.get("email"), password: values.get("password"), roleIds: selected } });
      router.refresh(); onCreated();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not create this account"); }
    finally { setSaving(false); }
  }
  return <form onSubmit={submit} className="space-y-4">
    {error && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    <label className="block space-y-1 text-sm font-medium text-slate-700">Full name<Input required minLength={2} name="name" autoComplete="name" /></label>
    <label className="block space-y-1 text-sm font-medium text-slate-700">Work email<Input required type="email" name="email" autoComplete="email" /></label>
    <label className="block space-y-1 text-sm font-medium text-slate-700">Temporary password<Input required type="password" name="password" minLength={8} autoComplete="new-password" /><span className="block text-xs font-normal text-slate-500">At least 8 characters. Share securely so they can sign in.</span></label>
    <fieldset className="space-y-2"><legend className="text-sm font-medium text-slate-700">Assign roles</legend>{roles.map(role => <label key={role.id} className="flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-sm"><input type="checkbox" checked={selected.includes(role.id)} onChange={event => setSelected(current => event.target.checked ? [...current, role.id] : current.filter(id => id !== role.id))} />{role.name}</label>)}{!roles.length && <p className="text-xs text-amber-700">No active roles are available.</p>}</fieldset>
    <Button type="submit" disabled={saving || selected.length === 0 || roles.length === 0} className="w-full">{saving ? "Creating account…" : "Create back-office user"}</Button>
  </form>;
}

function CreateRoleForm({ onCreated }: { onCreated: () => void }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setSaving(true);
    const values = new FormData(event.currentTarget);
    try {
      await apiRequest("roles", { method: "POST", json: { name: values.get("name"), description: values.get("description") } });
      router.refresh(); onCreated();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not create this role"); }
    finally { setSaving(false); }
  }
  return <form onSubmit={submit} className="space-y-4">{error && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}<label className="block space-y-1 text-sm font-medium text-slate-700">Role name<Input required minLength={2} maxLength={100} name="name" /></label><label className="block space-y-1 text-sm font-medium text-slate-700">Description<textarea name="description" maxLength={500} rows={3} className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm" /></label><Button type="submit" disabled={saving} className="w-full">{saving ? "Creating role…" : "Create role"}</Button></form>;
}

function EditRoleForm({ role, onSaved }: { role: AccessRecord; onSaved: () => void }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setSaving(true);
    const values = new FormData(event.currentTarget);
    try {
      await apiRequest(`roles/${role.id}`, { method: "PATCH", json: { name: values.get("name"), description: values.get("description") } });
      router.refresh(); onSaved();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not update this role"); }
    finally { setSaving(false); }
  }
  return <form onSubmit={submit} className="space-y-4">{error && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}<label className="block space-y-1 text-sm font-medium text-slate-700">Role name<Input required minLength={2} maxLength={100} name="name" defaultValue={role.name} /></label><label className="block space-y-1 text-sm font-medium text-slate-700">Description<textarea name="description" maxLength={500} rows={3} defaultValue={role.description ?? ""} className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm" /></label><Button type="submit" disabled={saving} className="w-full">{saving ? "Saving…" : "Save role details"}</Button></form>;
}

function RolePermissionDialog({ role, permissions, open, onOpenChange }: { role: AccessRecord; permissions: AvailablePermission[]; open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => { setSelected(role.permissions.map((item: AccessRecord) => item.permission.id)); setError(""); }, [role]);
  const grouped = Object.groupBy(permissions, item => item.module);
  async function save() {
    setError(""); setSaving(true);
    try {
      await apiRequest(`roles/${role.id}`, { method: "PATCH", json: { permissionIds: selected } });
      router.refresh(); onOpenChange(false);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not update role permissions"); }
    finally { setSaving(false); }
  }
  function toggle(id: string, checked: boolean) { setSelected(current => checked ? [...new Set([...current, id])] : current.filter(value => value !== id)); }
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="max-w-3xl"><DialogHeader><DialogTitle>Manage permissions · {role.name}</DialogTitle><DialogDescription>Select the admin actions this role should grant. Users assigned this role will receive these permissions.</DialogDescription></DialogHeader>
    {error && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    <div className="max-h-[55vh] space-y-5 overflow-y-auto pr-1">{Object.entries(grouped).sort(([a], [b]) => a.localeCompare(b)).map(([module, items]) => <fieldset key={module} className="rounded-lg border border-slate-200 p-3"><legend className="px-1 text-sm font-semibold capitalize text-slate-900">{module.replaceAll("-", " ")}</legend><div className="grid gap-2 sm:grid-cols-2">{(items ?? []).map(permission => <label key={permission.id} className="flex items-start gap-2 rounded-md bg-slate-50 p-2 text-sm"><input type="checkbox" className="mt-0.5" checked={selected.includes(permission.id)} onChange={event => toggle(permission.id, event.target.checked)} /><span><span className="block font-medium text-slate-800">{permission.action}</span><span className="block text-xs text-slate-500">{permission.key}</span></span></label>)}</div></fieldset>)}</div>
    {!permissions.length && <p className="text-sm text-amber-700">No permissions have been initialized in the database.</p>}
    <Button disabled={saving} onClick={() => void save()} className="w-full">{saving ? "Saving permissions…" : "Save permissions"}</Button>
  </DialogContent></Dialog>;
}

function PermissionCard({ item, canUpdate, canDelete }: { item: AccessRecord; canUpdate: boolean; canDelete: boolean }) {
  const [editOpen, setEditOpen] = useState(false);
  return (
    <div className="rounded-lg border border-slate-200 p-3">
      <div className="flex items-start justify-between gap-2">
        <span className="text-sm font-medium text-slate-800">{item.key}</span>
        <span className="shrink-0 text-xs text-slate-500">{item._count.roles} roles</span>
      </div>
      <p className="mt-1 text-xs text-slate-500">{item.description ?? `${item.action} ${item.module}`}</p>
      <div className="mt-3 flex items-center justify-between gap-2">
        <StatusBadge status={item.status} />
        <div className="flex flex-wrap justify-end gap-1">
          <Dialog>
            <DialogTrigger asChild><Button size="sm" variant="ghost">View</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Permission details</DialogTitle><DialogDescription>{item.key}</DialogDescription></DialogHeader>
              <dl className="grid grid-cols-2 gap-2 text-sm">
                <dt className="text-slate-500">Module</dt><dd>{item.module}</dd>
                <dt className="text-slate-500">Action</dt><dd>{item.action}</dd>
                <dt className="text-slate-500">Description</dt><dd>{item.description ?? "—"}</dd>
                <dt className="text-slate-500">Assigned roles</dt><dd>{item._count.roles}</dd>
                <dt className="text-slate-500">Status</dt><dd>{item.status}</dd>
              </dl>
            </DialogContent>
          </Dialog>
          {canUpdate && item.key !== "*" && (
            <>
              <Button size="sm" variant="ghost" onClick={() => setEditOpen(true)}>Edit</Button>
              <Dialog open={editOpen} onOpenChange={setEditOpen}>
                <DialogContent>
                  <DialogHeader><DialogTitle>Edit permission</DialogTitle><DialogDescription>Update its key, description or active status.</DialogDescription></DialogHeader>
                  <PermissionForm permission={item} onSaved={() => setEditOpen(false)} />
                </DialogContent>
              </Dialog>
            </>
          )}
          {canDelete && item.key !== "*" && item.status === "ACTIVE" && <DeleteRecordButton endpoint={`permissions/${item.id}`} label={item.key} noun="permission" />}
        </div>
      </div>
    </div>
  );
}
function PermissionForm({ permission, onSaved }: { permission?: AccessRecord; onSaved: () => void }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setSaving(true);
    const form = new FormData(event.currentTarget);
    const module = String(form.get("module") ?? "");
    const action = String(form.get("action") ?? "");
    try {
      const body = { module, action, key: `${module}.${action}`, description: form.get("description"), ...(permission ? { status: form.get("status") } : {}) };
      await apiRequest(permission ? `permissions/${permission.id}` : "permissions", { method: permission ? "PATCH" : "POST", json: body });
      router.refresh(); onSaved();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not save this permission"); }
    finally { setSaving(false); }
  }
  return <form onSubmit={submit} className="space-y-4">{error && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}<label className="block space-y-1 text-sm font-medium text-slate-700">Module key<Input required name="module" pattern="[a-z][a-z0-9-]*" defaultValue={permission?.module} placeholder="inventory" /></label><label className="block space-y-1 text-sm font-medium text-slate-700">Action key<Input required name="action" pattern="[a-z][a-z0-9-]*" defaultValue={permission?.action} placeholder="read" /></label><p className="-mt-2 text-xs text-slate-500">Permission key: {permission?.key ?? "module.action"}</p><label className="block space-y-1 text-sm font-medium text-slate-700">Description<textarea name="description" maxLength={300} rows={3} defaultValue={permission?.description ?? ""} className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm" /></label>{permission && <label className="block space-y-1 text-sm font-medium text-slate-700">Status<select name="status" defaultValue={permission.status} className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option></select></label>}<Button type="submit" disabled={saving} className="w-full">{saving ? "Saving…" : permission ? "Save permission" : "Add permission"}</Button></form>;
}

function DeleteRecordButton({ endpoint, label, noun = "role", description }: { endpoint: string; label: string; noun?: string; description?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  async function remove(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault(); setError(""); setSaving(true);
    try { await apiRequest(endpoint, { method: "DELETE" }); router.refresh(); setOpen(false); }
    catch (reason) { setError(reason instanceof Error ? reason.message : `Could not delete this ${noun}`); }
    finally { setSaving(false); }
  }
  const confirmation = description ?? `This will deactivate “${label}”. Access granted through it will stop applying.`;
  return <AlertDialog open={open} onOpenChange={setOpen}><AlertDialogTrigger asChild><Button size="sm" variant="destructive">Delete</Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete {noun}?</AlertDialogTitle><AlertDialogDescription>{confirmation}</AlertDialogDescription></AlertDialogHeader>{error && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}<AlertDialogFooter><AlertDialogCancel disabled={saving}>Cancel</AlertDialogCancel><AlertDialogAction disabled={saving} onClick={remove} className="bg-red-600 text-white hover:bg-red-700">{saving ? "Deleting..." : "Delete"}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>;
}
function Head({ children }: { children: React.ReactNode }) { return <th className="whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">{children}</th>; }
function Cell({ children }: { children: React.ReactNode }) { return <td className="border-t border-slate-100 px-4 py-3 align-top text-slate-700">{children}</td>; }
function Empty({ colSpan }: { colSpan: number }) { return <tr><td colSpan={colSpan} className="py-10 text-center text-sm text-slate-500">No back-office users found.</td></tr>; }
