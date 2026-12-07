(() => {
  const site = window.SITE;
  const supa = window.SupabasePublic;
  const doc = document;
  const root = doc.documentElement;
  const page = doc.body.dataset.page;

  const storage = {
    get: (key) => {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    set: (key, value) => {
      try {
        localStorage.setItem(key, value);
      } catch {}
    }
  };

  const supportedLangs = ["kk", "ru", "en"];
  const params = new URLSearchParams(location.search);
  const urlLang = params.get("lang");
  const requestedUser = (params.get("user") || "").trim().toLowerCase();
  const navLang = (navigator.language || "").slice(0, 2);
  let lang = supportedLangs.includes(urlLang)
    ? urlLang
    : supportedLangs.includes(storage.get("site-lang"))
      ? storage.get("site-lang")
      : supportedLangs.includes(navLang)
        ? navLang
        : "ru";

  const t = (path) => path.split(".").reduce((acc, part) => acc && acc[part], site[lang]);

  function mapErrorKey(err) {
    const msg = String((err && err.message) || "");
    if (msg.includes("USERNAME_TAKEN")) return "account.errTaken";
    if (msg.includes("INVALID_CREDENTIALS")) return "account.errCreds";
    if (msg.includes("INVALID_NAME")) return "account.errName";
    if (msg.includes("INVALID_USERNAME")) return "account.errUsername";
    if (msg.includes("INVALID_PASSWORD")) return "account.errPassword";
    if (msg.includes("INVALID_EMAIL")) return "account.errEmail";
    if (msg.includes("INVALID_LINK")) return "account.errLink";
    if (msg.includes("INVALID_TITLE")) return "account.errTitle";
    return "account.errGeneric";
  }

  function propagateUserParam() {
    if (!requestedUser) return;
    doc.querySelectorAll(".nav-links a, .brand, .nav-card").forEach((a) => {
      const href = a.getAttribute("href");
      if (!href || href.startsWith("http") || href.startsWith("mailto:") || href === "account.html") return;
      try {
        const u = new URL(href, location.href);
        u.searchParams.set("user", requestedUser);
        a.setAttribute("href", u.pathname.split("/").pop() + u.search);
      } catch {}
    });
  }

  function renderProfile() {
    const profile = site.profile;
    doc.querySelectorAll("[data-show]").forEach((el) => {
      const key = el.dataset.show;
      const val = profile[key];
      el.hidden = !(Array.isArray(val) ? val.length : val);
    });
    doc.querySelectorAll("[data-value]").forEach((el) => {
      const val = profile[el.dataset.value];
      el.textContent = val || "";
    });
    doc.querySelectorAll("[data-link]").forEach((el) => {
      const key = el.dataset.link;
      const val = profile[key];
      if (!val) {
        el.textContent = "";
        el.removeAttribute("href");
        return;
      }
      el.textContent = val;
      el.href = key === "email" ? `mailto:${val}` : val;
      if (key !== "email") el.rel = "noopener noreferrer";
    });
    doc.querySelectorAll("[data-list]").forEach((el) => {
      const items = profile[el.dataset.list] || [];
      el.replaceChildren();
      items.forEach((item) => {
        const li = doc.createElement("li");
        if (typeof item === "string") {
          li.textContent = item;
        } else {
          if (item.title) {
            const strong = doc.createElement("strong");
            strong.textContent = item.title;
            li.append(strong);
          }
          if (item.description) {
            const span = doc.createElement("span");
            span.textContent = item.description;
            li.append(span);
          }
          if (item.link) {
            const a = doc.createElement("a");
            a.href = item.link;
            a.textContent = item.link;
            a.target = "_blank";
            a.rel = "noopener noreferrer";
            li.append(a);
          }
        }
        el.append(li);
      });
    });

    if (page === "home" && profile.displayName) {
      const eyebrow = doc.querySelector(".home-hero .eyebrow");
      if (eyebrow) eyebrow.textContent = `${t("home.hello")} · ${profile.displayName}`;
    }

    const portfolioEmpty = doc.querySelector("[data-portfolio-empty]");
    if (portfolioEmpty) {
      portfolioEmpty.hidden = ["projects", "achievements", "extracurriculars", "hobbies"].some(
        (key) => profile[key].length
      );
    }
    const contactEmpty = doc.querySelector("[data-contact-empty]");
    if (contactEmpty) {
      contactEmpty.hidden = ["email", "linkedin", "github"].some((key) => profile[key]);
    }
    const plansEmpty = doc.querySelector("[data-plans-empty]");
    if (plansEmpty) plansEmpty.hidden = Boolean(profile.plans);
    const eduEmpty = doc.querySelector("[data-education-empty]");
    if (eduEmpty) {
      eduEmpty.hidden = ["major", "year", "school", "subjects"].some((key) =>
        Array.isArray(profile[key]) ? profile[key].length : profile[key]
      );
    }
  }

  function renderProfilesDirectory(list) {
    const dirEl = doc.querySelector("#profiles-directory");
    const emptyEl = doc.querySelector("#profiles-empty");
    if (!dirEl) return;
    dirEl.replaceChildren();
    if (!Array.isArray(list) || list.length === 0) {
      if (emptyEl) emptyEl.hidden = false;
      return;
    }
    if (emptyEl) emptyEl.hidden = true;
    list.forEach((p) => {
      const li = doc.createElement("li");
      const a = doc.createElement("a");
      a.href = `index.html?user=${encodeURIComponent(p.username)}`;
      a.textContent = p.display_name ? `${p.display_name} (@${p.username})` : `@${p.username}`;
      li.append(a);
      dirEl.append(li);
    });
  }

  async function syncFromSupabase() {
    if (!supa || !supa.isConfigured() || page === "notfound" || page === "account") return;
    try {
      const tasks = [supa.fetchPublicProfile(lang, requestedUser)];
      if (page === "home") tasks.push(supa.listPublicProfiles());
      const [remoteProfile, directory] = await Promise.all(tasks);
      if (remoteProfile) {
        site.profile = remoteProfile;
        renderProfile();
      }
      if (page === "home" && directory) {
        renderProfilesDirectory(directory);
      }
    } catch (err) {
      console.warn("Supabase sync skipped:", err);
    }
  }

  const themeBtn = doc.querySelector(".theme-toggle");
  const darkMedia = matchMedia("(prefers-color-scheme: dark)");
  function isDark() {
    return root.dataset.theme ? root.dataset.theme === "dark" : darkMedia.matches;
  }
  function updateThemeButton() {
    if (!themeBtn) return;
    const labelKey = isDark() ? "themeLight" : "themeDark";
    themeBtn.dataset.themeLabel = labelKey;
    themeBtn.setAttribute("aria-label", t(labelKey));
    themeBtn.setAttribute("title", t(labelKey));
    themeBtn.setAttribute("aria-pressed", String(isDark()));
  }

  const savedTheme = storage.get("site-theme");
  if (savedTheme === "light" || savedTheme === "dark") {
    root.dataset.theme = savedTheme;
  }
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      root.dataset.theme = isDark() ? "light" : "dark";
      storage.set("site-theme", root.dataset.theme);
      updateThemeButton();
    });
  }
  darkMedia.addEventListener("change", () => {
    if (!storage.get("site-theme")) updateThemeButton();
  });

  // Account page state & handlers
  let authMode = "login";
  let authStatusKey = "";
  let profileStatusKey = "";
  let entryStatusKey = "";
  let editLang = lang;
  let draftProfile = null;
  let myEntries = [];

  function syncDraftFromInputs() {
    if (!draftProfile) return;
    const val = (id) => (doc.querySelector(id)?.value || "").trim();
    draftProfile.display_name = val("#prof-name");
    draftProfile.university = Boolean(doc.querySelector("#prof-kbtu")?.checked);
    draftProfile[`major_${editLang}`] = val("#prof-major");
    draftProfile[`year_${editLang}`] = val("#prof-year");
    draftProfile[`school_${editLang}`] = val("#prof-school");
    draftProfile[`plans_${editLang}`] = val("#prof-plans");
    draftProfile.email = val("#prof-email");
    draftProfile.linkedin = val("#prof-linkedin");
    draftProfile.github = val("#prof-github");
  }

  function fillProfileInputs() {
    if (!draftProfile) return;
    const set = (id, v) => {
      const el = doc.querySelector(id);
      if (el) el.value = v || "";
    };
    set("#prof-name", draftProfile.display_name);
    const kbtuEl = doc.querySelector("#prof-kbtu");
    if (kbtuEl) kbtuEl.checked = draftProfile.university !== false;
    set("#prof-major", draftProfile[`major_${editLang}`]);
    set("#prof-year", draftProfile[`year_${editLang}`]);
    set("#prof-school", draftProfile[`school_${editLang}`]);
    set("#prof-plans", draftProfile[`plans_${editLang}`]);
    set("#prof-email", draftProfile.email);
    set("#prof-linkedin", draftProfile.linkedin);
    set("#prof-github", draftProfile.github);
    doc.querySelectorAll("[data-edit-lang]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.editLang === editLang));
    });
  }

  function renderMyEntries() {
    const listEl = doc.querySelector("#my-entries-list");
    const emptyEl = doc.querySelector("#my-entries-empty");
    if (!listEl) return;
    listEl.replaceChildren();
    if (emptyEl) emptyEl.hidden = myEntries.length > 0;
    const catMap = {
      subjects: "account.catSubjects",
      projects: "account.catProjects",
      achievements: "account.catAchievements",
      extracurriculars: "account.catExtracurriculars",
      hobbies: "account.catHobbies"
    };
    myEntries.forEach((row) => {
      const li = doc.createElement("li");
      li.className = "entry-row";
      const info = doc.createElement("div");
      const title =
        row[`title_${lang}`] || row.title_en || row.title_ru || row.title_kk || "";
      const desc =
        row[`description_${lang}`] || row.description_en || row.description_ru || row.description_kk || "";
      const catTag = doc.createElement("small");
      catTag.textContent = t(catMap[row.category] || "account.catProjects");
      info.append(catTag);
      const strong = doc.createElement("strong");
      strong.textContent = title;
      info.append(strong);
      if (desc) {
        const span = doc.createElement("span");
        span.textContent = desc;
        info.append(span);
      }
      if (row.link && /^https:\/\//i.test(row.link)) {
        const a = doc.createElement("a");
        a.href = row.link;
        a.textContent = row.link;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        info.append(a);
      }
      const delBtn = doc.createElement("button");
      delBtn.type = "button";
      delBtn.className = "secondary-button";
      delBtn.textContent = t("account.deleteBtn");
      delBtn.addEventListener("click", async () => {
        delBtn.disabled = true;
        try {
          await supa.deleteMyEntry(row.id);
          myEntries = myEntries.filter((e) => e.id !== row.id);
          renderMyEntries();
          entryStatusKey = "account.entryDeleted";
          const st = doc.querySelector("#entry-status");
          if (st) st.textContent = t(entryStatusKey);
        } catch (err) {
          entryStatusKey = mapErrorKey(err);
          const st = doc.querySelector("#entry-status");
          if (st) st.textContent = t(entryStatusKey);
        } finally {
          delBtn.disabled = false;
        }
      });
      li.append(info, delBtn);
      listEl.append(li);
    });
  }

  function updateAuthPanelMode() {
    const isReg = authMode === "register";
    doc.querySelectorAll("[data-auth-tab]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.authTab === authMode));
    });
    doc.querySelectorAll("[data-register-only]").forEach((el) => {
      el.hidden = !isReg;
    });
    const nameInput = doc.querySelector("#auth-name");
    if (nameInput) nameInput.required = isReg;
    const passInput = doc.querySelector("#auth-password");
    if (passInput) passInput.autocomplete = isReg ? "new-password" : "current-password";
    const heading = doc.querySelector("#auth-heading");
    if (heading) heading.textContent = t(isReg ? "account.tabRegister" : "account.tabLogin");
    const submitBtn = doc.querySelector("#auth-submit");
    if (submitBtn) submitBtn.textContent = t(isReg ? "account.registerBtn" : "account.loginBtn");
  }

  async function showCabinet() {
    const authPanel = doc.querySelector("#auth-panel");
    const cabinetPanel = doc.querySelector("#cabinet-panel");
    if (!authPanel || !cabinetPanel || !supa) return;
    const session = supa.getSession();
    if (!session) {
      authPanel.hidden = false;
      cabinetPanel.hidden = true;
      return;
    }
    try {
      const data = await supa.getMyAccount();
      authPanel.hidden = true;
      cabinetPanel.hidden = false;
      draftProfile = data.profile || { username: session.username, display_name: session.display_name, university: true };
      myEntries = Array.isArray(data.entries) ? data.entries : [];

      const heading = doc.querySelector("#cabinet-user-heading");
      if (heading) heading.textContent = `${draftProfile.display_name || session.display_name} (@${session.username})`;
      const linkEl = doc.querySelector("#public-profile-link");
      if (linkEl) {
        const relHref = `index.html?user=${encodeURIComponent(session.username)}`;
        const fullUrl = new URL(relHref, location.href).href;
        linkEl.href = relHref;
        linkEl.textContent = fullUrl;
      }
      fillProfileInputs();
      renderMyEntries();
    } catch {
      authPanel.hidden = false;
      cabinetPanel.hidden = true;
    }
  }

  function initAccountPage() {
    if (page !== "account") return;
    doc.querySelectorAll("[data-auth-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        authMode = btn.dataset.authTab;
        authStatusKey = "";
        const st = doc.querySelector("#auth-status");
        if (st) st.textContent = "";
        updateAuthPanelMode();
      });
    });

    doc.querySelectorAll("[data-edit-lang]").forEach((btn) => {
      btn.addEventListener("click", () => {
        syncDraftFromInputs();
        editLang = btn.dataset.editLang;
        fillProfileInputs();
      });
    });

    const authForm = doc.querySelector("#auth-form");
    if (authForm) {
      authForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const st = doc.querySelector("#auth-status");
        const submitBtn = doc.querySelector("#auth-submit");
        const nameVal = (doc.querySelector("#auth-name")?.value || "").trim();
        const userVal = (doc.querySelector("#auth-username")?.value || "").trim().toLowerCase();
        const passVal = doc.querySelector("#auth-password")?.value || "";

        if (authMode === "register" && (nameVal.length < 2 || nameVal.length > 80)) {
          authStatusKey = "account.errName";
          if (st) st.textContent = t(authStatusKey);
          return;
        }
        if (!/^[a-z0-9][a-z0-9_.-]{2,29}$/.test(userVal)) {
          authStatusKey = "account.errUsername";
          if (st) st.textContent = t(authStatusKey);
          return;
        }
        if (passVal.length < 6 || passVal.length > 128) {
          authStatusKey = "account.errPassword";
          if (st) st.textContent = t(authStatusKey);
          return;
        }

        if (submitBtn) submitBtn.disabled = true;
        authStatusKey = "";
        if (st) st.textContent = "...";
        try {
          if (authMode === "register") {
            await supa.registerAccount(nameVal, userVal, passVal);
          } else {
            await supa.loginAccount(userVal, passVal);
          }
          authForm.reset();
          await showCabinet();
        } catch (err) {
          authStatusKey = mapErrorKey(err);
          if (st) st.textContent = t(authStatusKey);
        } finally {
          if (submitBtn) submitBtn.disabled = false;
        }
      });
    }

    const logoutBtn = doc.querySelector("#logout-btn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", async () => {
        await supa.logoutAccount();
        draftProfile = null;
        myEntries = [];
        await showCabinet();
      });
    }

    const copyBtn = doc.querySelector("#copy-link-btn");
    if (copyBtn) {
      copyBtn.addEventListener("click", async () => {
        const linkEl = doc.querySelector("#public-profile-link");
        if (!linkEl) return;
        try {
          await navigator.clipboard.writeText(linkEl.textContent);
          copyBtn.textContent = t("account.copied");
          setTimeout(() => {
            copyBtn.textContent = t("account.copyLink");
          }, 2000);
        } catch {}
      });
    }

    const profForm = doc.querySelector("#profile-form");
    if (profForm) {
      profForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        syncDraftFromInputs();
        const st = doc.querySelector("#profile-status");
        const btn = doc.querySelector("#profile-save-btn");
        if (!draftProfile.display_name || draftProfile.display_name.length < 2) {
          profileStatusKey = "account.errName";
          if (st) st.textContent = t(profileStatusKey);
          return;
        }
        if (draftProfile.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draftProfile.email)) {
          profileStatusKey = "account.errEmail";
          if (st) st.textContent = t(profileStatusKey);
          return;
        }
        if ((draftProfile.linkedin && !/^https:\/\//i.test(draftProfile.linkedin)) ||
            (draftProfile.github && !/^https:\/\//i.test(draftProfile.github))) {
          profileStatusKey = "account.errLink";
          if (st) st.textContent = t(profileStatusKey);
          return;
        }

        if (btn) btn.disabled = true;
        profileStatusKey = "account.saving";
        if (st) st.textContent = t(profileStatusKey);
        try {
          const updated = await supa.saveMyProfile({
            displayName: draftProfile.display_name,
            university: draftProfile.university,
            major_kk: draftProfile.major_kk,
            major_ru: draftProfile.major_ru,
            major_en: draftProfile.major_en,
            year_kk: draftProfile.year_kk,
            year_ru: draftProfile.year_ru,
            year_en: draftProfile.year_en,
            school_kk: draftProfile.school_kk,
            school_ru: draftProfile.school_ru,
            school_en: draftProfile.school_en,
            plans_kk: draftProfile.plans_kk,
            plans_ru: draftProfile.plans_ru,
            plans_en: draftProfile.plans_en,
            email: draftProfile.email,
            linkedin: draftProfile.linkedin,
            github: draftProfile.github
          });
          if (updated) draftProfile = updated;
          const heading = doc.querySelector("#cabinet-user-heading");
          if (heading) heading.textContent = `${draftProfile.display_name} (@${draftProfile.username})`;
          profileStatusKey = "account.saved";
          if (st) st.textContent = t(profileStatusKey);
        } catch (err) {
          profileStatusKey = mapErrorKey(err);
          if (st) st.textContent = t(profileStatusKey);
        } finally {
          if (btn) btn.disabled = false;
        }
      });
    }

    const entryForm = doc.querySelector("#entry-form");
    if (entryForm) {
      entryForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const st = doc.querySelector("#entry-status");
        const btn = doc.querySelector("#entry-add-btn");
        const cat = doc.querySelector("#entry-category")?.value || "projects";
        const titleVal = (doc.querySelector("#entry-title")?.value || "").trim();
        const descVal = (doc.querySelector("#entry-desc")?.value || "").trim();
        const linkVal = (doc.querySelector("#entry-link")?.value || "").trim();

        if (!titleVal) {
          entryStatusKey = "account.errTitle";
          if (st) st.textContent = t(entryStatusKey);
          return;
        }
        if (linkVal && !/^https:\/\//i.test(linkVal)) {
          entryStatusKey = "account.errLink";
          if (st) st.textContent = t(entryStatusKey);
          return;
        }

        if (btn) btn.disabled = true;
        entryStatusKey = "account.saving";
        if (st) st.textContent = t(entryStatusKey);
        try {
          const payload = {
            category: cat,
            title_kk: editLang === "kk" ? titleVal : "",
            title_ru: editLang === "ru" ? titleVal : "",
            title_en: editLang === "en" ? titleVal : "",
            description_kk: editLang === "kk" ? descVal : "",
            description_ru: editLang === "ru" ? descVal : "",
            description_en: editLang === "en" ? descVal : "",
            link: linkVal
          };
          const created = await supa.addMyEntry(payload);
          if (created) myEntries.push(created);
          entryForm.reset();
          renderMyEntries();
          entryStatusKey = "account.entryAdded";
          if (st) st.textContent = t(entryStatusKey);
        } catch (err) {
          entryStatusKey = mapErrorKey(err);
          if (st) st.textContent = t(entryStatusKey);
        } finally {
          if (btn) btn.disabled = false;
        }
      });
    }

    updateAuthPanelMode();
    showCabinet();
  }

  function applyLanguage() {
    root.lang = lang;
    doc.querySelectorAll("[data-i18n]").forEach((el) => {
      const text = t(el.dataset.i18n);
      if (typeof text === "string") el.textContent = text;
    });
    doc.querySelectorAll("[data-i18n-aria]").forEach((el) => {
      el.setAttribute("aria-label", t(el.dataset.i18nAria));
    });
    doc.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      el.setAttribute("placeholder", t(el.dataset.i18nPlaceholder));
    });

    const pageTitle = page === "notfound" ? t("notfound.h1") : t("nav." + page);
    const fullTitle = page === "home" ? `${t("site")} — ${pageTitle}` : `${pageTitle} — ${t("site")}`;
    const desc = t(
      {
        home: "home.lead",
        education: "education.intro",
        portfolio: "portfolio.intro",
        plans: "plans.intro",
        contact: "contact.intro",
        account: "account.intro",
        notfound: "notfound.text"
      }[page]
    );
    doc.title = fullTitle;
    [
      ["description", desc],
      ["og:title", fullTitle],
      ["og:description", desc]
    ].forEach(([name, content]) => {
      const meta = doc.querySelector(`meta[name="${name}"],meta[property="${name}"]`);
      if (meta) meta.content = content;
    });

    doc.querySelectorAll("[data-lang]").forEach((btn) => {
      const active = btn.dataset.lang === lang;
      btn.setAttribute("aria-pressed", String(active));
      if (active) btn.setAttribute("aria-current", "true");
      else btn.removeAttribute("aria-current");
    });

    updateThemeButton();
    storage.set("site-lang", lang);

    if (page === "account") {
      updateAuthPanelMode();
      renderMyEntries();
      if (authStatusKey) {
        const st = doc.querySelector("#auth-status");
        if (st) st.textContent = t(authStatusKey);
      }
      if (profileStatusKey) {
        const st = doc.querySelector("#profile-status");
        if (st) st.textContent = t(profileStatusKey);
      }
      if (entryStatusKey) {
        const st = doc.querySelector("#entry-status");
        if (st) st.textContent = t(entryStatusKey);
      }
    }
  }

  function switchLanguage(nextLang) {
    if (!supportedLangs.includes(nextLang)) return;
    lang = nextLang;
    applyLanguage();
    syncFromSupabase();
    try {
      const url = new URL(location.href);
      url.searchParams.set("lang", nextLang);
      history.replaceState(null, "", url);
    } catch {}
  }

  doc.querySelectorAll("[data-lang]").forEach((btn) => {
    btn.addEventListener("click", () => switchLanguage(btn.dataset.lang));
  });

  const header = doc.querySelector(".site-header");
  const menuBtn = doc.querySelector(".menu-toggle");
  function closeMenu(focusToggle = false) {
    if (!header || !menuBtn) return;
    header.dataset.menuOpen = "false";
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.dataset.i18n = "menu";
    menuBtn.dataset.i18nAria = "menu";
    menuBtn.setAttribute("aria-label", t("menu"));
    menuBtn.textContent = t("menu");
    if (focusToggle) menuBtn.focus();
  }
  if (menuBtn && header) {
    menuBtn.addEventListener("click", () => {
      const open = header.dataset.menuOpen !== "true";
      header.dataset.menuOpen = String(open);
      menuBtn.setAttribute("aria-expanded", String(open));
      const key = open ? "close" : "menu";
      menuBtn.dataset.i18n = key;
      menuBtn.dataset.i18nAria = key;
      menuBtn.setAttribute("aria-label", t(key));
      menuBtn.textContent = t(key);
    });
    doc.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeMenu(true);
    });
    doc.querySelectorAll(".nav-links a").forEach((a) => {
      a.addEventListener("click", () => closeMenu());
    });
  }

  const activeNav = doc.querySelector(`.nav-links [data-nav="${page}"]`);
  if (activeNav) activeNav.setAttribute("aria-current", "page");

  if (!matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
    root.classList.add("motion-ready");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );
    doc.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
  } else {
    doc.querySelectorAll(".reveal").forEach((el) => el.classList.add("is-visible"));
  }

  propagateUserParam();
  renderProfile();
  applyLanguage();
  syncFromSupabase();
  initAccountPage();
})();
