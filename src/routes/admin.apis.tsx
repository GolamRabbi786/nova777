import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Cable,
  CheckCircle2,
  KeyRound,
  Loader2,
  Pencil,
  Play,
  Plus,
  Trash2,
  Wifi,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { BRAND } from "@/lib/brand";
import {
  adminDeleteApi,
  adminListApis,
  adminSaveApi,
  adminTestApi,
  type ApiInput,
} from "@/lib/admin.functions";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge, Empty, FieldLabel, PageHeader, Panel, inputCls, textareaCls } from "@/components/admin/ui";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/apis")({
  head: () => ({
    meta: [
      { title: `Game APIs — ${BRAND.name} Admin` },
      { name: "description", content: "Connect BigBang or any other game API and test it in one click." },
      { property: "og:title", content: `Game APIs — ${BRAND.name} Admin` },
      { property: "og:description", content: "Connect BigBang or any other game API and test it in one click." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ApisPage,
});

type ApiRow = Awaited<ReturnType<typeof adminListApis>>[number];
type TestResult = Awaited<ReturnType<typeof adminTestApi>>;

type FormState = Omit<ApiInput, "list_body" | "launch_body" | "extra_headers"> & {
  list_body: string;
  launch_body: string;
  extra_headers: string;
  has_key?: boolean;
};

const json = (v: unknown) => (v == null ? "" : JSON.stringify(v, null, 2));

const TEMPLATES: Record<string, Partial<FormState>> = {
  custom: {
    kind: "custom",
    name: "",
    slug: "",
    base_url: "https://",
    auth_type: "header",
    auth_name: "X-API-Key",
    list_method: "GET",
    list_path: "/games",
    list_items_path: "data",
    field_id: "id",
    field_title: "name",
    field_thumbnail: "thumbnail",
    field_provider: "provider",
    field_type: "type",
    launch_method: "POST",
    launch_path: "/games/launch",
    launch_body: json({ game_id: "{{game_id}}", language: "{{language}}", demo: true }),
    launch_url_path: "url",
  },
  bigbang: {
    kind: "bigbang",
    name: "BigBang",
    slug: "bigbang-2",
    base_url: "https://api.bigbangcasino.bet/api/v1",
    auth_type: "header",
    auth_name: "X-API-Key",
  },
};

const BLANK: FormState = {
  slug: "",
  name: "",
  kind: "custom",
  enabled: true,
  sort_order: 10,
  base_url: "https://",
  auth_type: "header",
  auth_name: "X-API-Key",
  api_key: "",
  clear_key: false,
  extra_headers: "",
  list_method: "GET",
  list_path: "/games",
  list_body: "",
  list_items_path: "data",
  field_id: "id",
  field_title: "name",
  field_thumbnail: "thumbnail",
  field_provider: "provider",
  field_type: "type",
  launch_method: "POST",
  launch_path: "/games/launch",
  launch_body: "",
  launch_url_path: "url",
  notes: "",
};

function rowToForm(r: ApiRow): FormState {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    kind: r.kind as FormState["kind"],
    enabled: r.enabled,
    sort_order: r.sort_order,
    base_url: r.base_url,
    auth_type: r.auth_type as FormState["auth_type"],
    auth_name: r.auth_name,
    api_key: "",
    clear_key: false,
    has_key: !!r.has_key,
    extra_headers: r.extra_headers && Object.keys(r.extra_headers as object).length ? json(r.extra_headers) : "",
    list_method: r.list_method as FormState["list_method"],
    list_path: r.list_path,
    list_body: json(r.list_body),
    list_items_path: r.list_items_path,
    field_id: r.field_id,
    field_title: r.field_title,
    field_thumbnail: r.field_thumbnail,
    field_provider: r.field_provider,
    field_type: r.field_type,
    launch_method: r.launch_method as FormState["launch_method"],
    launch_path: r.launch_path,
    launch_body: json(r.launch_body),
    launch_url_path: r.launch_url_path,
    notes: r.notes ?? "",
  };
}

function parseObj(label: string, text: string): Record<string, unknown> | null {
  if (!text.trim()) return null;
  let v: unknown;
  try {
    v = JSON.parse(text);
  } catch {
    throw new Error(`${label} is not valid JSON`);
  }
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new Error(`${label} must be a JSON object { … }`);
  return v as Record<string, unknown>;
}

function formToInput(f: FormState): ApiInput {
  const headers = parseObj("Extra headers", f.extra_headers) ?? {};
  const { has_key: _hk, ...rest } = f;
  return {
    ...rest,
    notes: f.notes?.trim() ? f.notes : null,
    extra_headers: Object.fromEntries(Object.entries(headers).map(([k, v]) => [k, String(v)])),
    list_body: parseObj("Game list body", f.list_body),
    launch_body: parseObj("Launch body", f.launch_body),
  };
}

function ApisPage() {
  const list = useServerFn(adminListApis);
  const save = useServerFn(adminSaveApi);
  const del = useServerFn(adminDeleteApi);
  const test = useServerFn(adminTestApi);
  const apis = useQuery({ queryKey: ["admin-apis"], queryFn: () => list() });
  const [form, setForm] = useState<FormState | null>(null);
  const [toDelete, setToDelete] = useState<ApiRow | null>(null);
  const [testing, setTesting] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, TestResult>>({});

  async function runTest(r: ApiRow, withLaunch: boolean) {
    setTesting(r.id + (withLaunch ? "-l" : ""));
    try {
      const res = await test({ data: { id: r.id, withLaunch } });
      setResults((m) => ({ ...m, [r.id]: res }));
      if (res.ok) toast.success(`${r.name}: ${res.count} games found`);
      else toast.error(`${r.name}: ${res.error}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Test failed");
    } finally {
      setTesting(null);
    }
  }

  async function toggleEnabled(r: ApiRow, enabled: boolean) {
    try {
      await save({ data: { ...formToInput(rowToForm(r)), enabled } });
      toast.success(enabled ? `${r.name} is on` : `${r.name} is off — its games are hidden`);
      apis.refetch();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not update");
    }
  }

  return (
    <>
      <PageHeader
        title="Game APIs"
        subtitle="Connect any game provider. Games from every switched-on API appear in the lobby together."
        actions={
          <>
            <Button variant="soft" onClick={() => setForm({ ...BLANK, ...TEMPLATES["bigbang"] })}>
              <Plus /> BigBang account
            </Button>
            <Button variant="hero" onClick={() => setForm({ ...BLANK, ...TEMPLATES["custom"] })}>
              <Plus /> Add custom API
            </Button>
          </>
        }
      />

      {apis.isLoading && <div className="h-40 animate-pulse rounded-2xl bg-card" />}
      {apis.data && apis.data.length === 0 && (
        <Panel>
          <Empty text="No game APIs yet. Add one to fill your lobby." />
        </Panel>
      )}

      <div className="grid gap-4 xl:grid-cols-2">
        {(apis.data ?? []).map((r) => {
          const res = results[r.id];
          return (
            <Panel key={r.id} className={cn(!r.enabled && "opacity-70")}>
              <div className="flex items-start gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-primary text-primary-foreground shadow-glow">
                  <Cable className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-lg font-semibold">{r.name}</p>
                    <Badge tone={r.kind === "bigbang" ? "gold" : "info"}>{r.kind === "bigbang" ? "BigBang" : "Custom"}</Badge>
                    {r.enabled ? <Badge tone="success">On</Badge> : <Badge>Off</Badge>}
                  </div>
                  <p className="truncate font-mono text-xs text-muted-foreground">{r.base_url}</p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                    <KeyRound className="size-3" />
                    {r.has_key
                      ? "API key saved"
                      : r.kind === "bigbang"
                        ? "Using the saved BigBang key"
                        : r.auth_type === "none"
                          ? "No key needed"
                          : "No key saved yet"}
                    <span className="mx-1">·</span> short name <span className="font-mono">{r.slug}</span>
                  </p>
                </div>
                <Switch checked={r.enabled} onCheckedChange={(v) => toggleEnabled(r, v)} aria-label="Switch on or off" />
              </div>
              {r.notes && <p className="mt-3 rounded-lg bg-surface px-3 py-2 text-xs text-muted-foreground">{r.notes}</p>}

              <div className="mt-4 flex flex-wrap gap-2">
                <Button size="sm" variant="soft" disabled={!!testing} onClick={() => runTest(r, false)}>
                  {testing === r.id ? <Loader2 className="animate-spin" /> : <Wifi />} Test connection
                </Button>
                <Button size="sm" variant="soft" disabled={!!testing} onClick={() => runTest(r, true)}>
                  {testing === r.id + "-l" ? <Loader2 className="animate-spin" /> : <Play />} Test game launch
                </Button>
                <Button size="sm" variant="soft" onClick={() => setForm(rowToForm(r))}>
                  <Pencil /> Edit
                </Button>
                <Button size="sm" variant="soft" className="text-brand-red" onClick={() => setToDelete(r)}>
                  <Trash2 /> Delete
                </Button>
              </div>

              {res && <TestBox res={res} />}
            </Panel>
          );
        })}
      </div>

      <Panel title="How to connect any game API" className="mt-6">
        <ol className="list-decimal space-y-1.5 pl-5 text-sm text-muted-foreground">
          <li>Click <b className="text-foreground">Add custom API</b>, give it a name and paste the API address and key from the provider.</li>
          <li>Under <b className="text-foreground">Game list</b>, enter the address that lists games, and where the list sits in the reply (for example <code className="font-mono">data</code> or <code className="font-mono">data.games</code>).</li>
          <li>Tell us which fields hold the game id, name, picture, provider and type.</li>
          <li>Under <b className="text-foreground">Launch</b>, enter the address that opens a game and where the game link sits in the reply. Use <code className="font-mono">{"{{game_id}}"}</code>, <code className="font-mono">{"{{language}}"}</code> and <code className="font-mono">{"{{user_id}}"}</code> anywhere — they are filled in automatically.</li>
          <li>Save, then press <b className="text-foreground">Test connection</b>. The test shows the first game exactly as the provider sent it, so you can fix field names quickly.</li>
        </ol>
      </Panel>

      <Dialog open={!!form} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto border-border bg-card text-card-foreground">
          {form && (
            <ApiForm
              initial={form}
              onSaved={() => {
                setForm(null);
                apis.refetch();
              }}
              save={(d) => save({ data: d })}
            />
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent className="border-border bg-card text-card-foreground">
          <AlertDialogTitle>Delete {toDelete?.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            Its games disappear from the lobby. Players' history stays. You can add it again later.
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (!toDelete) return;
                try {
                  await del({ data: { id: toDelete.id } });
                  toast.success("Deleted");
                  apis.refetch();
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : "Could not delete");
                }
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function TestBox({ res }: { res: TestResult }) {
  if (!res.ok)
    return (
      <div className="mt-4 flex items-start gap-2 rounded-xl border border-brand-red/40 bg-brand-red/10 p-3 text-sm text-brand-red">
        <XCircle className="mt-0.5 size-4 shrink-0" />
        {res.error}
      </div>
    );
  return (
    <div className="mt-4 space-y-3 rounded-xl border border-success/40 bg-success/5 p-3">
      <p className="flex items-center gap-2 text-sm font-semibold text-success">
        <CheckCircle2 className="size-4" /> Connected — {res.count} games in {(res.listMs / 1000).toFixed(1)}s
      </p>
      {res.launch && (
        <p className={cn("text-xs", res.launch.ok ? "text-success" : "text-brand-red")}>
          Launch test: {res.launch.ok ? "OK — " : "failed — "}
          <span className="break-all">{res.launch.message}</span>
        </p>
      )}
      <div className="flex gap-2 overflow-x-auto scrollbar-none">
        {res.sample.map((g) => (
          <div key={g.id} className="w-20 shrink-0">
            <div className="aspect-square overflow-hidden rounded-lg bg-surface-2">
              {g.thumbnail && <img src={g.thumbnail} alt="" className="h-full w-full object-cover" />}
            </div>
            <p className="mt-1 truncate text-[10px]">{g.title}</p>
          </div>
        ))}
      </div>
      {res.firstRaw && (
        <details className="text-xs">
          <summary className="cursor-pointer text-muted-foreground">First game as the API sent it</summary>
          <pre className="mt-2 max-h-56 overflow-auto rounded-lg bg-background p-2 font-mono text-[11px]">{res.firstRaw}</pre>
        </details>
      )}
    </div>
  );
}

function ApiForm({
  initial,
  save,
  onSaved,
}: {
  initial: FormState;
  save: (d: ApiInput) => Promise<unknown>;
  onSaved: () => void;
}) {
  const [f, setF] = useState<FormState>(initial);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((s) => ({ ...s, [k]: v }));
  const custom = f.kind === "custom";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await save(formToInput(f));
      toast.success("Game API saved");
      onSaved();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not save";
      toast.error(msg.startsWith("[") ? "Please check the highlighted fields" : msg);
    } finally {
      setBusy(false);
    }
  }

  const text = (k: keyof FormState, label: string, hint?: string, placeholder?: string) => (
    <FieldLabel label={label} hint={hint}>
      <input
        className={inputCls}
        value={String(f[k] ?? "")}
        placeholder={placeholder}
        onChange={(e) => set(k, e.target.value as never)}
      />
    </FieldLabel>
  );

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <DialogTitle className="text-xl">{f.id ? `Edit ${initial.name}` : "Add game API"}</DialogTitle>
        <DialogDescription>
          {custom
            ? "Works with most JSON game APIs. Fill in what your provider's documents say."
            : "Built-in BigBang connection. Only the address and key are needed."}
        </DialogDescription>
      </div>

      <section className="grid gap-3 sm:grid-cols-2">
        {text("name", "Name", "Shown in the admin panel", "e.g. Star Games")}
        <FieldLabel label="Short name" hint="Lowercase, used inside game links. Changing it breaks old favourites.">
          <input
            className={inputCls}
            value={f.slug}
            placeholder="e.g. stargames"
            onChange={(e) => set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
          />
        </FieldLabel>
        <div className="sm:col-span-2">{text("base_url", "API address", "The part every request starts with", "https://api.provider.com/v1")}</div>
        <FieldLabel label="Order" hint="Lower numbers load first">
          <input className={inputCls} type="number" value={f.sort_order} onChange={(e) => set("sort_order", Number(e.target.value) || 0)} />
        </FieldLabel>
        <label className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 text-sm">
          Switched on
          <Switch checked={f.enabled} onCheckedChange={(v) => set("enabled", v)} />
        </label>
      </section>

      <section className="space-y-3 rounded-xl border border-border p-3">
        <p className="text-sm font-semibold">Login / API key</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <FieldLabel label="How the key is sent">
            <select className={inputCls} value={f.auth_type} onChange={(e) => set("auth_type", e.target.value as FormState["auth_type"])}>
              <option value="header">In a header (e.g. X-API-Key)</option>
              <option value="bearer">Bearer token (Authorization)</option>
              <option value="query">In the address (?api_key=…)</option>
              <option value="none">No key needed</option>
            </select>
          </FieldLabel>
          {(f.auth_type === "header" || f.auth_type === "query") &&
            text("auth_name", f.auth_type === "header" ? "Header name" : "Parameter name", undefined, f.auth_type === "header" ? "X-API-Key" : "api_key")}
          {f.auth_type !== "none" && (
            <div className="sm:col-span-2">
              <FieldLabel
                label="API key"
                hint={
                  f.has_key
                    ? "A key is saved. Leave empty to keep it."
                    : f.kind === "bigbang"
                      ? "Leave empty to use the BigBang key already saved for this site."
                      : "Stored safely on the server, never shown to players."
                }
              >
                <input
                  className={inputCls}
                  type="password"
                  autoComplete="off"
                  value={f.api_key ?? ""}
                  placeholder={f.has_key ? "•••••••• (saved)" : "Paste key"}
                  onChange={(e) => set("api_key", e.target.value)}
                />
              </FieldLabel>
              {f.has_key && (
                <label className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                  <input type="checkbox" checked={!!f.clear_key} onChange={(e) => set("clear_key", e.target.checked)} />
                  Remove the saved key
                </label>
              )}
            </div>
          )}
          {custom && (
            <div className="sm:col-span-2">
              <FieldLabel label="Extra headers (optional)" hint='JSON, e.g. { "X-Operator-Id": "123" }'>
                <textarea className={textareaCls} value={f.extra_headers} onChange={(e) => set("extra_headers", e.target.value)} />
              </FieldLabel>
            </div>
          )}
        </div>
      </section>

      {custom && (
        <>
          <section className="space-y-3 rounded-xl border border-border p-3">
            <p className="text-sm font-semibold">Game list</p>
            <div className="grid gap-3 sm:grid-cols-[120px_1fr]">
              <FieldLabel label="Method">
                <select className={inputCls} value={f.list_method} onChange={(e) => set("list_method", e.target.value as FormState["list_method"])}>
                  <option>GET</option>
                  <option>POST</option>
                </select>
              </FieldLabel>
              {text("list_path", "Address", "Added after the API address", "/games?limit=5000")}
            </div>
            {f.list_method === "POST" && (
              <FieldLabel label="Request body (JSON)">
                <textarea className={textareaCls} value={f.list_body} onChange={(e) => set("list_body", e.target.value)} />
              </FieldLabel>
            )}
            {text("list_items_path", "Where the list is in the reply", 'e.g. "data" or "data.games". Empty = the reply itself is the list.')}
            <p className="pt-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Field names in each game</p>
            <div className="grid gap-3 sm:grid-cols-3">
              {text("field_id", "Game id")}
              {text("field_title", "Game name")}
              {text("field_thumbnail", "Picture")}
              {text("field_provider", "Provider")}
              {text("field_type", "Type (slot/live/crash)")}
            </div>
          </section>

          <section className="space-y-3 rounded-xl border border-border p-3">
            <p className="text-sm font-semibold">Launch a game</p>
            <div className="grid gap-3 sm:grid-cols-[120px_1fr]">
              <FieldLabel label="Method">
                <select className={inputCls} value={f.launch_method} onChange={(e) => set("launch_method", e.target.value as FormState["launch_method"])}>
                  <option>GET</option>
                  <option>POST</option>
                </select>
              </FieldLabel>
              {text("launch_path", "Address", "You can use {{game_id}} here", "/games/{{game_id}}/launch")}
            </div>
            {f.launch_method === "POST" && (
              <FieldLabel label="Request body (JSON)" hint="{{game_id}}, {{language}}, {{user_id}} are filled in automatically. Keep demo / free-play on.">
                <textarea className={textareaCls} value={f.launch_body} onChange={(e) => set("launch_body", e.target.value)} />
              </FieldLabel>
            )}
            {text("launch_url_path", "Where the game link is in the reply", 'e.g. "url", "data.game_url"')}
          </section>
        </>
      )}

      <FieldLabel label="Notes (optional)">
        <input className={inputCls} value={f.notes ?? ""} onChange={(e) => set("notes", e.target.value)} />
      </FieldLabel>

      <div className="flex justify-end gap-2">
        <Button type="submit" variant="hero" size="lg" disabled={busy}>
          {busy && <Loader2 className="animate-spin" />} Save
        </Button>
      </div>
    </form>
  );
}
