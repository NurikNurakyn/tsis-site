(() => {
  const cfg = window.SUPABASE_CONFIG || {};
  let cachedRaw = null;

  function getBaseUrl() {
    const raw = (cfg.url || "").trim().replace(/\/+$/, "");
    return /^https:\/\/[a-z0-9.-]+/i.test(raw) ? raw : "";
  }

  function getAnonKey() {
    return (cfg.anonKey || "").trim();
  }

  function isConfigured() {
    return Boolean(getBaseUrl() && getAnonKey());
  }

  function buildHeaders(extra = {}) {
    const key = getAnonKey();
    return Object.assign(
      {
        apikey: key,
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json"
      },
      extra
    );
  }

  async function request(path, options = {}) {
    const base = getBaseUrl();
    if (!base || !getAnonKey()) {
      throw new Error("Supabase is not configured");
    }
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 8000) : null;
    try {
      const res = await fetch(`${base}/rest/v1/${path}`, {
        ...options,
        signal: controller ? controller.signal : undefined,
        headers: buildHeaders(options.headers)
      });
      if (!res.ok) {
        throw new Error(`Supabase error: ${res.status}`);
      }
      if (res.status === 204) return null;
      const text = await res.text();
      return text ? JSON.parse(text) : null;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function pickLang(row, prefix, lang) {
    for (const code of [lang, "en", "ru", "kk"]) {
      const val = row[`${prefix}_${code}`];
      if (typeof val === "string" && val.trim()) return val.trim();
    }
    return "";
  }

  function safeHttpsUrl(url) {
    if (typeof url !== "string") return "";
    const trimmed = url.trim();
    return /^https:\/\//i.test(trimmed) ? trimmed : "";
  }

  function safeEmail(email) {
    if (typeof email !== "string") return "";
    const trimmed = email.trim();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) && trimmed.length <= 254 ? trimmed : "";
  }

  function projectProfile(raw, lang) {
    const { profiles, entries } = raw;
    const p = Array.isArray(profiles) && profiles[0] ? profiles[0] : null;
    const grouped = {
      subjects: [],
      projects: [],
      achievements: [],
      extracurriculars: [],
      hobbies: []
    };

    if (Array.isArray(entries)) {
      entries.forEach((row) => {
        if (!grouped[row.category]) return;
        const title = pickLang(row, "title", lang);
        const description = pickLang(row, "description", lang);
        const link = safeHttpsUrl(row.link);
        if (!title && !description) return;
        if (description || link) {
          grouped[row.category].push({ title, description, link });
        } else {
          grouped[row.category].push(title);
        }
      });
    }

    if (!p && (!Array.isArray(entries) || entries.length === 0)) {
      return null;
    }

    return {
      university: p ? Boolean(p.university) : true,
      major: p ? pickLang(p, "major", lang) : "",
      year: p ? pickLang(p, "year", lang) : "",
      school: p ? pickLang(p, "school", lang) : "",
      plans: p ? pickLang(p, "plans", lang) : "",
      email: p ? safeEmail(p.email) : "",
      linkedin: p ? safeHttpsUrl(p.linkedin) : "",
      github: p ? safeHttpsUrl(p.github) : "",
      subjects: grouped.subjects,
      projects: grouped.projects,
      achievements: grouped.achievements,
      extracurriculars: grouped.extracurriculars,
      hobbies: grouped.hobbies
    };
  }

  async function fetchPublicProfile(lang) {
    if (!cachedRaw) {
      const [profiles, entries] = await Promise.all([
        request("site_profile?id=eq.1&select=*"),
        request("site_entries?is_published=eq.true&order=sort_order.asc,id.asc&select=*")
      ]);
      cachedRaw = { profiles, entries };
    }
    return projectProfile(cachedRaw, lang);
  }

  async function submitContactMessage(payload) {
    await request("contact_messages", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify(payload)
    });
  }

  window.SupabasePublic = {
    isConfigured,
    fetchPublicProfile,
    submitContactMessage
  };
})();
