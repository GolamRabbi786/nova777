import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/integrations/supabase/types";

/** Every admin function re-checks the caller's role on the server. */
async function assertAdmin(ctx: { supabase: SupabaseClient<Database>; userId: string }) {
  const { data, error } = await ctx.supabase.rpc("has_role", { _user_id: ctx.userId, _role: "admin" });
  if (error || !data) throw new Error("Admins only");
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function adminEmailFor(username: string): string {
  return `${username.trim().toLowerCase()}@admin.nova777.app`;
}

/** Checks the admin username/password saved in secrets and makes sure that account exists. */
export const adminSignIn = createServerFn({ method: "POST" })
  .inputValidator((d: { username: string; password: string }) =>
    z.object({ username: z.string().min(1).max(64), password: z.string().min(1).max(128) }).parse(d),
  )
  .handler(async ({ data }) => {
    const expectedUser = process.env["ADMIN_USERNAME"] ?? "";
    const expectedPass = process.env["ADMIN_PASSWORD"] ?? "";
    if (!expectedUser || !expectedPass) throw new Error("Admin login is not set up");
    const ok =
      safeEqual(data.username.trim().toLowerCase(), expectedUser.trim().toLowerCase()) &&
      safeEqual(data.password, expectedPass);
    if (!ok) {
      await new Promise((r) => setTimeout(r, 600));
      throw new Error("Wrong username or password");
    }
    // The sign-in account uses a long random server secret as its real password, so the
    // short admin password never has to pass the auth service's weak-password check.
    const accountPass = process.env["ADMIN_ACCOUNT_SECRET"] ?? "";
    if (accountPass.length < 32) throw new Error("Admin login is not set up");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const email = adminEmailFor(expectedUser);
    const { data: existing, error: lookupErr } = await supabaseAdmin.rpc("admin_user_id_by_email", {
      _email: email,
    });
    if (lookupErr) throw new Error("Could not prepare the admin account");
    let id = existing as string | null;
    if (!id) {
      const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
        email,
        password: accountPass,
        email_confirm: true,
        user_metadata: { phone: expectedUser },
      });
      if (error || !created.user) {
        console.error("Admin account create failed:", error?.message);
        throw new Error("Could not create the admin account");
      }
      id = created.user.id;
    }
    const { error: roleErr } = await supabaseAdmin
      .from("user_roles")
      .upsert({ user_id: id, role: "admin" }, { onConflict: "user_id,role", ignoreDuplicates: true });
    if (roleErr) throw new Error("Could not grant admin access");
    await supabaseAdmin.from("profiles").update({ nickname: expectedUser }).eq("id", id);

    const { createClient } = await import("@supabase/supabase-js");
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
    const authClient = createClient<Database>(process.env["SUPABASE_URL"]!, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const h = new Headers(init?.headers);
          if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
          h.set("apikey", key);
          return fetch(input, { ...init, headers: h });
        },
      },
    });
    let { data: signed, error: signErr } = await authClient.auth.signInWithPassword({ email, password: accountPass });
    if (signErr) {
      // Account existed with an older password: reset it to the server secret and retry once.
      await supabaseAdmin.auth.admin.updateUserById(id, { password: accountPass });
      ({ data: signed, error: signErr } = await authClient.auth.signInWithPassword({ email, password: accountPass }));
    }
    if (signErr || !signed.session) {
      console.error("Admin sign-in failed:", signErr?.message);
      throw new Error("Could not sign in the admin account");
    }
    return { access_token: signed.session.access_token, refresh_token: signed.session.refresh_token };
  });

// ---------- Game APIs ----------

const jsonObj = z.record(z.string(), z.unknown());
const apiSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().regex(/^[a-z0-9][a-z0-9-]{1,30}$/, "Short name: 2–31 lowercase letters, numbers or -"),
  name: z.string().trim().min(1).max(60),
  kind: z.enum(["bigbang", "custom"]),
  enabled: z.boolean(),
  sort_order: z.number().int().min(-1000).max(1000),
  base_url: z.string().trim().url().max(500).refine((u) => /^https?:\/\//i.test(u), "Use an https:// address"),
  auth_type: z.enum(["none", "header", "bearer", "query"]),
  auth_name: z.string().trim().max(100),
  api_key: z.string().max(4000).optional(),
  clear_key: z.boolean().optional(),
  extra_headers: z.record(z.string(), z.string()),
  list_method: z.enum(["GET", "POST"]),
  list_path: z.string().trim().max(500),
  list_body: jsonObj.nullable(),
  list_items_path: z.string().trim().max(200),
  field_id: z.string().trim().min(1).max(100),
  field_title: z.string().trim().min(1).max(100),
  field_thumbnail: z.string().trim().max(100),
  field_provider: z.string().trim().max(100),
  field_type: z.string().trim().max(100),
  launch_method: z.enum(["GET", "POST"]),
  launch_path: z.string().trim().max(500),
  launch_body: jsonObj.nullable(),
  launch_url_path: z.string().trim().max(200),
  notes: z.string().max(1000).nullable(),
});
export type ApiInput = z.infer<typeof apiSchema>;

export const API_COLUMNS =
  "id, slug, name, kind, enabled, sort_order, base_url, auth_type, auth_name, has_key, extra_headers, list_method, list_path, list_body, list_items_path, field_id, field_title, field_thumbnail, field_provider, field_type, launch_method, launch_path, launch_body, launch_url_path, notes, created_at, updated_at";

export const adminListApis = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await context.supabase
      .from("game_apis")
      .select(API_COLUMNS)
      .order("sort_order")
      .order("created_at");
    if (error) throw new Error(error.message);
    return data;
  });

export const adminSaveApi = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: ApiInput) => {
    const r = apiSchema.safeParse(d);
    if (!r.success) {
      const i = r.error.issues[0];
      throw new Error(`${i?.path.join(".") || "Form"}: ${i?.message ?? "invalid"}`);
    }
    return r.data;
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { id, api_key, clear_key, ...rest } = data;
    const row = {
      ...rest,
      list_body: rest.list_body as Json,
      launch_body: rest.launch_body as Json,
      extra_headers: rest.extra_headers,
      updated_at: new Date().toISOString(),
      ...(clear_key ? { api_key: null } : api_key?.trim() ? { api_key: api_key.trim() } : {}),
    };
    const q = id
      ? context.supabase.from("game_apis").update(row).eq("id", id).select("id").single()
      : context.supabase.from("game_apis").insert(row).select("id").single();
    const { data: saved, error } = await q;
    if (error) {
      if (/duplicate|unique/i.test(error.message)) throw new Error("That short name is already used");
      throw new Error(error.message);
    }
    const { clearCatalogCaches } = await import("./catalog.server");
    clearCatalogCaches();
    return saved;
  });

export const adminDeleteApi = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { error } = await context.supabase.from("game_apis").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    const { clearCatalogCaches } = await import("./catalog.server");
    clearCatalogCaches();
    return { ok: true };
  });

export const adminTestApi = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string; withLaunch?: boolean }) =>
    z.object({ id: z.string().uuid(), withLaunch: z.boolean().optional() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    // The saved key is needed for the call, so read the full row with the server client.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin.from("game_apis").select("*").eq("id", data.id).single();
    if (error || !row) throw new Error("Game API not found");
    const { testApi } = await import("./catalog.server");
    try {
      const r = await testApi(row, !!data.withLaunch);
      return { ok: true as const, ...r };
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : "Connection failed" };
    }
  });

export const adminRefreshCatalog = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { clearCatalogCaches, getCatalog } = await import("./catalog.server");
    clearCatalogCaches();
    const all = await getCatalog({ includeHidden: true });
    return { count: all.length };
  });

// ---------- Providers ----------

export const adminListProviders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { getProviders } = await import("./catalog.server");
    return getProviders({ includeHidden: true });
  });

const providerSchema = z.object({
  slug: z.string().trim().min(1).max(80),
  logo_url: z.string().trim().max(1000).url("Enter a valid logo address").nullable().refine((url) => !url || /^https:\/\//i.test(url), "Logo must use an https:// address"),
  hidden: z.boolean(),
  featured: z.boolean(),
  sort_order: z.number().int().min(-1000).max(1000),
});

export const adminSaveProvider = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: z.input<typeof providerSchema>) => providerSchema.parse(data))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const isDefault = !data.logo_url && !data.hidden && !data.featured && data.sort_order === 0;
    const query = isDefault
      ? context.supabase.from("provider_settings").delete().eq("provider_slug", data.slug)
      : context.supabase.from("provider_settings").upsert(
          {
            provider_slug: data.slug,
            logo_url: data.logo_url,
            hidden: data.hidden,
            featured: data.featured,
            sort_order: data.sort_order,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "provider_slug" },
        );
    const { error } = await query;
    if (error) throw new Error(error.message);
    const { clearCatalogCaches } = await import("./catalog.server");
    clearCatalogCaches();
    return { ok: true };
  });

// ---------- Games ----------

export const adminListGames = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: {
    q?: string | undefined;
    source?: string | undefined;
    filter?: "all" | "hidden" | "featured" | undefined;
    offset?: number | undefined;
  }) =>
    z
      .object({
        q: z.string().max(80).optional(),
        source: z.string().max(40).optional(),
        filter: z.enum(["all", "hidden", "featured"]).optional(),
        offset: z.number().int().min(0).max(100000).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { getCatalog } = await import("./catalog.server");
    let list = await getCatalog({ includeHidden: true });
    if (data.source) list = list.filter((g) => g.source === data.source);
    if (data.filter === "hidden") list = list.filter((g) => g.hidden);
    if (data.filter === "featured") list = list.filter((g) => g.featured);
    if (data.q) {
      const n = data.q.toLowerCase();
      list = list.filter((g) => g.title.toLowerCase().includes(n) || g.provider.toLowerCase().includes(n));
    }
    const offset = data.offset ?? 0;
    return { total: list.length, items: list.slice(offset, offset + 48) };
  });

export const adminSetGameFlag = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { game_key: string; title: string; hidden: boolean; featured: boolean }) =>
    z
      .object({
        game_key: z.string().min(1).max(200),
        title: z.string().max(200),
        hidden: z.boolean(),
        featured: z.boolean(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const q =
      !data.hidden && !data.featured
        ? context.supabase.from("game_settings").delete().eq("game_key", data.game_key)
        : context.supabase
            .from("game_settings")
            .upsert({ ...data, updated_at: new Date().toISOString() }, { onConflict: "game_key" });
    const { error } = await q;
    if (error) throw new Error(error.message);
    const { clearCatalogCaches } = await import("./catalog.server");
    clearCatalogCaches();
    return { ok: true };
  });
