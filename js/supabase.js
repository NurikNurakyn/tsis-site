(() => {
  const cfg = window.SUPABASE_CONFIG || {};
  const SESSION_KEY = "tsis-auth-session";
  const profileCache = new Map();

  function getBaseUrl() {
    const raw = (cfg.url || "")
      .trim()
      .replace(/\/(rest|auth)\/v1\/?.*$/i, "")
      .replace(/\/+$/, "");
    return /^https:\/\/[a-z0-9.-]+/i.test(raw) ? raw : "";
  }

  function getAnonKey() {
    return (cfg.anonKey || "").trim();
  }

  function isConfigured() {
    return Boolean(getBaseUrl() && getAnonKey());
  }

  function getSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.token && parsed.username ? parsed : null;
    } catch {
      return null;
    }
  }

  function setSession(session) {
    try {
      if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      else localStorage.removeItem(SESSION_KEY);
    } catch {}
  }

  function clearCache() {
    profileCache.clear();
  }

  function buildHeaders(extra = {}) {
    const key = getAnonKey();
    const headers = {
      apikey: key,
      "Content-Type": "application/json"
    };
    if (key.startsWith("eyJ")) {
      headers.Authorization = `Bearer ${key}`;
    }
    return Object.assign(headers, extra);
  }

  async function request(path, options = {}) {
    const base = getBaseUrl();
    if (!base || !getAnonKey()) {
      throw new Error("NOT_CONFIGURED");
    }
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 10000) : null;
    try {
      const res = await fetch(`${base}/rest/v1/${path}`, {
        ...options,
        signal: controller ? controller.signal : undefined,
        headers: buildHeaders(options.headers)
      });
      const text = res.status === 204 ? "" : await res.text();
      let data = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        data = null;
      }
      if (!res.ok) {
        const msg = (data && (data.message || data.error_description || data.error)) || `HTTP_${res.status}`;
        const err = new Error(msg);
        err.status = res.status;
        throw err;
      }
      return data;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function rpc(fnName, params) {
    return request(`rpc/${fnName}`, {
      method: "POST",
      body: JSON.stringify(params || {})
    });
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
    const { profile: p, entries } = raw;
    if (!p && (!Array.isArray(entries) || entries.length === 0)) return null;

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
          grouped[row.category].push({ id: row.id, title, description, link });
        } else {
          grouped[row.category].push(title);
        }
      });
    }

    return {
      username: p ? p.username : "",
      displayName: p ? p.display_name || p.username : "",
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

  async function listPublicProfiles() {
    const rows = await request("site_profiles?select=username,display_name&order=updated_at.desc&limit=30");
    return Array.isArray(rows) ? rows : [];
  }

  async function fetchPublicProfile(lang, requestedUsername) {
    const session = getSession();
    const targetUser = (requestedUsername || (session && session.username) || "").trim().toLowerCase();
    const cacheKey = targetUser || "__latest__";

    if (!profileCache.has(cacheKey)) {
      const profileQuery = targetUser
        ? `site_profiles?username=eq.${encodeURIComponent(targetUser)}&select=*&limit=1`
        : "site_profiles?select=*&order=updated_at.desc&limit=1";

      const profiles = await request(profileQuery);
      const p = Array.isArray(profiles) && profiles[0] ? profiles[0] : null;
      if (!p) {
        return null;
      }
      const entries = await request(
        `site_entries?user_id=eq.${encodeURIComponent(p.user_id)}&is_published=eq.true&order=sort_order.asc,id.asc&select=*`
      );
      profileCache.set(cacheKey, { profile: p, entries: Array.isArray(entries) ? entries : [] });
    }

    return projectProfile(profileCache.get(cacheKey), lang);
  }

  async function registerAccount(displayName, username, password) {
    const data = await rpc("register_account", {
      p_display_name: displayName,
      p_username: username,
      p_password: password
    });
    setSession(data);
    clearCache();
    return data;
  }

  async function loginAccount(username, password) {
    const data = await rpc("login_account", {
      p_username: username,
      p_password: password
    });
    setSession(data);
    clearCache();
    return data;
  }

  async function logoutAccount() {
    const session = getSession();
    setSession(null);
    clearCache();
    if (session && session.token) {
      try {
        await rpc("logout_account", { p_token: session.token });
      } catch {}
    }
  }

  async function getMyAccount() {
    const session = getSession();
    if (!session) throw new Error("UNAUTHORIZED");
    try {
      return await rpc("get_my_account", { p_token: session.token });
    } catch (err) {
      if (String(err.message).includes("UNAUTHORIZED")) {
        setSession(null);
      }
      throw err;
    }
  }

  async function saveMyProfile(payload) {
    const session = getSession();
    if (!session) throw new Error("UNAUTHORIZED");
    const updated = await rpc("save_my_profile", {
      p_token: session.token,
      p_display_name: payload.displayName,
      p_university: payload.university,
      p_major_kk: payload.major_kk,
      p_major_ru: payload.major_ru,
      p_major_en: payload.major_en,
      p_year_kk: payload.year_kk,
      p_year_ru: payload.year_ru,
      p_year_en: payload.year_en,
      p_school_kk: payload.school_kk,
      p_school_ru: payload.school_ru,
      p_school_en: payload.school_en,
      p_plans_kk: payload.plans_kk,
      p_plans_ru: payload.plans_ru,
      p_plans_en: payload.plans_en,
      p_email: payload.email,
      p_linkedin: payload.linkedin,
      p_github: payload.github
    });
    if (updated && updated.display_name) {
      setSession({ ...session, display_name: updated.display_name });
    }
    clearCache();
    return updated;
  }

  async function addMyEntry(payload) {
    const session = getSession();
    if (!session) throw new Error("UNAUTHORIZED");
    const row = await rpc("add_my_entry", {
      p_token: session.token,
      p_category: payload.category,
      p_title_kk: payload.title_kk,
      p_title_ru: payload.title_ru,
      p_title_en: payload.title_en,
      p_description_kk: payload.description_kk,
      p_description_ru: payload.description_ru,
      p_description_en: payload.description_en,
      p_link: payload.link
    });
    clearCache();
    return row;
  }

  async function deleteMyEntry(entryId) {
    const session = getSession();
    if (!session) throw new Error("UNAUTHORIZED");
    await rpc("delete_my_entry", {
      p_token: session.token,
      p_entry_id: entryId
    });
    clearCache();
  }

  window.SupabasePublic = {
    isConfigured,
    getSession,
    setSession,
    clearCache,
    listPublicProfiles,
    fetchPublicProfile,
    registerAccount,
    loginAccount,
    logoutAccount,
    getMyAccount,
    saveMyProfile,
    addMyEntry,
    deleteMyEntry
  };
})();
