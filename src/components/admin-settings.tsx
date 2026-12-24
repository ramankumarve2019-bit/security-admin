"use client";

import * as React from "react";
import {
  Building2,
  Check,
  Monitor,
  Moon,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
} from "lucide-react";
import { usePreferences } from "@/components/preferences-provider";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { runAction } from "@/components/toaster";
import { apiRequest } from "@/lib/api-client";
import {
  ACCENT_OPTIONS,
  DENSITY_OPTIONS,
  MOTION_OPTIONS,
  THEME_OPTIONS,
  type DensityMode,
  type MotionMode,
  type ThemeMode,
} from "@/lib/preferences";
import { ORG_SETTING_LABELS, type OrgSettings } from "@/lib/settings";
import { cn } from "@/lib/utils";

const ORG_FIELDS: (keyof OrgSettings)[] = [
  "companyName",
  "legalName",
  "supportEmail",
  "phone",
  "address",
  "city",
  "state",
  "pinCode",
  "gstNumber",
  "website",
];

function OptionGroup<T extends string>({
  options,
  value,
  onChange,
  columns = 3,
}: {
  options: { value: T; label: string; hint?: string; icon?: React.ReactNode }[];
  value: T;
  onChange: (value: T) => void;
  columns?: number;
}) {
  return (
    <div
      className="grid gap-3"
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={active}
            className={cn(
              "flex items-center gap-3 rounded-xl border p-3 text-left transition",
              active
                ? "border-[var(--brand)] bg-[var(--brand)]/5 ring-1 ring-[var(--brand)]/30"
                : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50",
            )}
          >
            {option.icon ? (
              <span
                className={cn(
                  "grid size-9 shrink-0 place-items-center rounded-lg",
                  active
                    ? "bg-[var(--brand)] text-white"
                    : "bg-slate-100 text-slate-500",
                )}
              >
                {option.icon}
              </span>
            ) : null}
            <span className="min-w-0">
              <span className="block text-sm font-medium text-slate-900">
                {option.label}
              </span>
              {option.hint ? (
                <span className="mt-0.5 block text-xs text-slate-500">
                  {option.hint}
                </span>
              ) : null}
            </span>
            {active ? (
              <Check className="ml-auto size-4 shrink-0 text-[var(--brand)]" />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onCheckedChange,
  disabled,
}: {
  label: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-slate-200 py-4 last:border-b-0">
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-900">{label}</p>
        <p className="mt-1 text-xs text-slate-500">{description}</p>
      </div>
      <Switch
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        aria-label={label}
      />
    </div>
  );
}

function AppearanceTab() {
  const { preferences, setPreference, resetPreferences } = usePreferences();

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Theme</CardTitle>
          <CardDescription>
            Switch between the light and dark palettes, or follow the operating
            system setting.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <OptionGroup<ThemeMode>
            columns={3}
            value={preferences.theme}
            onChange={(value) => setPreference("theme", value)}
            options={THEME_OPTIONS.map((option) => ({
              ...option,
              icon:
                option.value === "light" ? (
                  <Sun className="size-4" />
                ) : option.value === "dark" ? (
                  <Moon className="size-4" />
                ) : (
                  <Monitor className="size-4" />
                ),
            }))}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Accent colour</CardTitle>
          <CardDescription>
            The accent is used for primary actions, links and charts.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            {ACCENT_OPTIONS.map((option) => {
              const active = option.value === preferences.accent;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setPreference("accent", option.value)}
                  aria-pressed={active}
                  className={cn(
                    "flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition",
                    active
                      ? "border-slate-400 bg-slate-50 text-slate-900"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300",
                  )}
                >
                  <span
                    className="size-4 rounded-full"
                    style={{ backgroundColor: option.swatch }}
                  />
                  {option.label}
                  {active ? <Check className="size-4 text-slate-500" /> : null}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Density</CardTitle>
          <CardDescription>
            Compact density fits more records on screen by tightening the table
            rows.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <OptionGroup<DensityMode>
            columns={2}
            value={preferences.density}
            onChange={(value) => setPreference("density", value)}
            options={DENSITY_OPTIONS}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Animations</CardTitle>
          <CardDescription>
            Reduce motion removes transitions and animations across the
            console.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <OptionGroup<MotionMode>
            columns={2}
            value={preferences.motion}
            onChange={(value) => setPreference("motion", value)}
            options={MOTION_OPTIONS}
          />
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button variant="outline" onClick={resetPreferences}>
          <RotateCcw className="size-4" />
          Reset appearance
        </Button>
      </div>
    </div>
  );
}

function ConsoleTab() {
  const { preferences, setPreference } = usePreferences();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Console preferences</CardTitle>
        <CardDescription>
          These options are stored in this browser and apply to your console
          only.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ToggleRow
          label="Show read notifications"
          description="Include notifications that have already been read in the notifications list."
          checked={preferences.showReadNotifications}
          onCheckedChange={(checked) =>
            setPreference("showReadNotifications", checked)
          }
        />
        <ToggleRow
          label="Show unread badge"
          description="Display the number of unread notifications on the bell icon in the top bar."
          checked={preferences.showNotificationBadge}
          onCheckedChange={(checked) =>
            setPreference("showNotificationBadge", checked)
          }
        />
        <ToggleRow
          label="Show Announcements"
          description="Show the Announcements section in the admin navigation on this browser."
          checked={preferences.showAnnouncements}
          onCheckedChange={(checked) => setPreference("showAnnouncements", checked)}
        />
        <ToggleRow
          label="Show Messages"
          description="Show the Messages section in the admin navigation on this browser."
          checked={preferences.showMessages}
          onCheckedChange={(checked) => setPreference("showMessages", checked)}
        />
        <ToggleRow
          label="Show Notifications"
          description="Show Notifications in the admin navigation and the top bar on this browser."
          checked={preferences.showNotifications}
          onCheckedChange={(checked) => setPreference("showNotifications", checked)}
        />
      </CardContent>
    </Card>
  );
}

function OrganizationTab({
  organization,
  canUpdate,
}: {
  organization: OrgSettings;
  canUpdate: boolean;
}) {
  const [values, setValues] = React.useState<OrgSettings>(organization);
  const [saved, setSaved] = React.useState<OrgSettings>(organization);
  const [saving, setSaving] = React.useState(false);

  const dirty = ORG_FIELDS.some((field) => values[field] !== saved[field]);

  async function save() {
    setSaving(true);
    await runAction(
      () =>
        apiRequest<OrgSettings>("/api/v1/settings", {
          method: "PUT",
          json: values,
        }),
      {
        success: "Organization settings saved",
        failure: "Could not save the organization settings",
        onSuccess: (result) => {
          setValues(result);
          setSaved(result);
        },
      },
    );
    setSaving(false);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Organization</CardTitle>
        <CardDescription>
          Company details used across the console, reports and client
          communication.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 sm:grid-cols-2">
          {ORG_FIELDS.map((field) => (
            <label
              key={field}
              className={cn(
                "grid gap-1.5",
                field === "address" && "sm:col-span-2",
              )}
            >
              <span className="text-sm font-medium text-slate-700">
                {ORG_SETTING_LABELS[field]}
              </span>
              <Input
                value={values[field]}
                disabled={!canUpdate}
                onChange={(event) =>
                  setValues((current) => ({
                    ...current,
                    [field]: event.target.value,
                  }))
                }
                placeholder={ORG_SETTING_LABELS[field]}
              />
            </label>
          ))}
        </div>

        {!canUpdate ? (
          <p className="mt-4 text-xs text-slate-500">
            You have read-only access to the organization settings.
          </p>
        ) : null}

        <div className="mt-6 flex justify-end gap-2">
          <Button
            variant="outline"
            disabled={!canUpdate}
            onClick={() => setValues(saved)}
          >
            Discard
          </Button>
          <Button
            disabled={!canUpdate || saving || !dirty}
            onClick={save}
          >
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function SessionTab({
  user,
  roles,
  permissions,
  sessionExpiry,
}: {
  user: { name: string; email: string };
  roles: string[];
  permissions: number;
  sessionExpiry: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Session and access</CardTitle>
        <CardDescription>
          Details of the session that is currently signed in to the console.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Signed in as
            </dt>
            <dd className="mt-1 text-sm text-slate-900">
              {user.name || "Administrator"}
            </dd>
            <dd className="text-sm text-slate-500">{user.email}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Roles
            </dt>
            <dd className="mt-1 text-sm text-slate-900">
              {roles.join(", ") || "No role assigned"}
            </dd>
            <dd className="text-sm text-slate-500">
              {permissions} permission{permissions === 1 ? "" : "s"} granted
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Session expires
            </dt>
            <dd className="mt-1 text-sm text-slate-900">{sessionExpiry}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Appearance
            </dt>
            <dd className="mt-1 text-sm text-slate-900">
              Appearance preferences are stored per browser
            </dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}

export function AdminSettings({
  organization,
  canUpdateOrganization,
  user,
  roles,
  permissions,
  sessionExpiry,
}: {
  organization: OrgSettings;
  canUpdateOrganization: boolean;
  user: { name: string; email: string };
  roles: string[];
  permissions: number;
  sessionExpiry: string;
}) {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-950">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Appearance, console and organization settings for the back office.
        </p>
      </header>

      <Tabs defaultValue="appearance">
        <TabsList>
          <TabsTrigger value="appearance">
            <SlidersHorizontal className="size-4" />
            Appearance
          </TabsTrigger>
          <TabsTrigger value="console">
            <Monitor className="size-4" />
            Console
          </TabsTrigger>
          <TabsTrigger value="organization">
            <Building2 className="size-4" />
            Organization
          </TabsTrigger>
          <TabsTrigger value="session">
            <ShieldCheck className="size-4" />
            Session
          </TabsTrigger>
        </TabsList>

        <TabsContent value="appearance">
          <AppearanceTab />
        </TabsContent>
        <TabsContent value="console">
          <ConsoleTab />
        </TabsContent>
        <TabsContent value="organization">
          <OrganizationTab
            organization={organization}
            canUpdate={canUpdateOrganization}
          />
        </TabsContent>
        <TabsContent value="session">
          <SessionTab
            user={user}
            roles={roles}
            permissions={permissions}
            sessionExpiry={sessionExpiry}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
