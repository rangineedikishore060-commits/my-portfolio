import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = url && anonKey
  ? createClient(url, anonKey, {
      auth: {
        storage: window.sessionStorage,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export function requireSupabase() {
  if (!supabase) {
    throw new Error("The portfolio database is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, then rebuild the site.");
  }
  return supabase;
}

export async function getPublishedPortfolio() {
  const client = requireSupabase();
  const [profile, settings, entries] = await Promise.all([
    client.from("portfolio_profile").select("content").eq("id", 1).single(),
    client.from("portfolio_settings").select("content").eq("id", 1).single(),
    client.from("portfolio_entries")
      .select("id, section, content, published, featured, display_order")
      .eq("published", true)
      .order("display_order", { ascending: true }),
  ]);

  for (const result of [profile, settings, entries]) {
    if (result.error) throw result.error;
  }

  const content = {};
  for (const entry of entries.data) {
    (content[entry.section] ||= []).push({
      ...entry.content,
      id: entry.id,
      published: entry.published,
      featured: entry.featured,
      display_order: entry.display_order,
    });
  }

  return {
    profile: profile.data.content,
    settings: settings.data.content,
    projects: content.projects || [],
    skills: content.skills || [],
    certificates: content.certificates || [],
    education: content.education || [],
    experience: content.experience || [],
    achievements: content.achievements || [],
  };
}

export async function getAdminEntries(section) {
  const { data, error } = await requireSupabase()
    .from("portfolio_entries")
    .select("id, section, content, published, featured, display_order")
    .eq("section", section)
    .order("display_order", { ascending: true });
  if (error) throw error;
  return data.map((entry) => ({
    ...entry.content,
    id: entry.id,
    published: entry.published,
    featured: entry.featured,
    display_order: entry.display_order,
  }));
}

export async function saveAdminEntry(section, entry) {
  const { id, published, featured, display_order, ...content } = entry;
  const record = {
    section,
    content,
    published: Boolean(published),
    featured: Boolean(featured),
    display_order: Number(display_order) || 0,
  };
  const query = requireSupabase().from("portfolio_entries");
  const result = id
    ? await query.update(record).eq("id", id).select("id").single()
    : await query.insert(record).select("id").single();
  if (result.error) throw result.error;
  return result.data;
}

export async function deleteAdminEntry(id) {
  const { error } = await requireSupabase()
    .from("portfolio_entries")
    .delete()
    .eq("id", id);
  if (error) throw error;
}

export async function saveAdminDocument(table, content) {
  const { data, error } = await requireSupabase()
    .from(table)
    .upsert({ id: 1, content }, { onConflict: "id" })
    .select("content")
    .single();
  if (error) throw error;
  return data.content;
}

export async function uploadPortfolioFile(file, folder) {
  const client = requireSupabase();
  const fileTypes = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
    "application/pdf": "pdf",
  };
  const extension = fileTypes[file.type];
  if (!extension) throw new Error("Choose a JPG, PNG, WebP, GIF, or PDF file.");
  const isPdf = extension === "pdf";
  const maxSize = isPdf ? 15 * 1024 * 1024 : 10 * 1024 * 1024;
  if (file.size > maxSize) {
    throw new Error(`Files must be ${isPdf ? "15" : "10"} MB or smaller.`);
  }

  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const signature = Array.from(bytes);
  const validSignature = {
    "image/jpeg": signature[0] === 0xff && signature[1] === 0xd8 && signature[2] === 0xff,
    "image/png": signature.slice(0, 8).join(",") === "137,80,78,71,13,10,26,10",
    "image/gif": String.fromCharCode(...signature.slice(0, 6)).match(/^GIF8[79]a$/),
    "image/webp": String.fromCharCode(...signature.slice(0, 4)) === "RIFF"
      && String.fromCharCode(...signature.slice(8, 12)) === "WEBP",
    "application/pdf": String.fromCharCode(...signature.slice(0, 5)) === "%PDF-",
  }[file.type];
  if (!validSignature) throw new Error("The file contents do not match the selected file type.");

  const path = `${folder}/${crypto.randomUUID()}.${extension}`;
  const { error } = await client.storage.from("portfolio-assets").upload(path, file, {
    contentType: file.type,
    cacheControl: "3600",
    upsert: false,
  });
  if (error) throw error;
  return client.storage.from("portfolio-assets").getPublicUrl(path).data.publicUrl;
}
