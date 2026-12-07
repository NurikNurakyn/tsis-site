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
  const urlLang = new URLSearchParams(location.search).get("lang");
  const navLang = (navigator.language || "").slice(0, 2);
  let lang = supportedLangs.includes(urlLang)
    ? urlLang
    : supportedLangs.includes(storage.get("site-lang"))
      ? storage.get("site-lang")
      : supportedLangs.includes(navLang)
        ? navLang
        : "ru";

  const t = (path) => path.split(".").reduce((acc, part) => acc && acc[part], site[lang]);

  function applyContactMode() {
    if (!supa || !supa.isConfigured()) return;
    const noRecip = doc.querySelector("[data-no-recipient]");
    if (noRecip) noRecip.hidden = true;
    const hint = doc.querySelector("[data-i18n='contact.formHint']");
    if (hint) hint.textContent = t("contact.formHintSupabase");
    const submitBtn = doc.querySelector("#contact-form button[type='submit']");
    if (submitBtn) submitBtn.textContent = t("contact.submitSupabase");
    const privacy = doc.querySelector("[data-i18n='contact.privacyText']");
    if (privacy) privacy.textContent = t("contact.privacyTextSupabase");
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
    const noRecip = doc.querySelector("[data-no-recipient]");
    if (noRecip) {
      noRecip.hidden = Boolean(profile.email) || Boolean(supa && supa.isConfigured());
    }
  }

  async function syncFromSupabase() {
    if (!supa || !supa.isConfigured()) return;
    if (page === "home" || page === "notfound") return;
    try {
      const remoteProfile = await supa.fetchPublicProfile(lang);
      if (remoteProfile) {
        site.profile = remoteProfile;
        renderProfile();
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

  const form = doc.querySelector("#contact-form");
  let formSubmitted = false;
  let formStatusKey = "";

  function setFieldError(input, msgKey) {
    const errEl = doc.querySelector(`[data-error-for="${input.id}"]`);
    input.setAttribute("aria-invalid", msgKey ? "true" : "false");
    if (errEl) errEl.textContent = msgKey ? t(msgKey) : "";
    return !msgKey;
  }

  function validateField(input) {
    const val = input.value.trim();
    if (input.id === "name") {
      return setFieldError(input, val.length < 2 || val.length > 80 ? "contact.requiredName" : "");
    }
    if (input.id === "email") {
      return setFieldError(
        input,
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val) || val.length > 254 ? "contact.requiredEmail" : ""
      );
    }
    return setFieldError(
      input,
      val.length < 10 || val.length > 1500 ? "contact.requiredMessage" : ""
    );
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
    applyContactMode();
    storage.set("site-lang", lang);

    if (form && formSubmitted) {
      form.querySelectorAll("input,textarea").forEach(validateField);
    }
    if (form && formStatusKey) {
      const statusEl = form.querySelector(".form-status");
      if (statusEl) statusEl.textContent = t(formStatusKey);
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

  if (form) {
    const inputs = [...form.querySelectorAll("input,textarea")];
    inputs.forEach((input) => {
      input.addEventListener("blur", () => validateField(input));
      input.addEventListener("input", () => {
        if (formSubmitted) validateField(input);
      });
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      formSubmitted = true;
      if (!inputs.map(validateField).every(Boolean)) {
        inputs.find((el) => el.getAttribute("aria-invalid") === "true")?.focus();
        return;
      }

      const [name, email, message] = inputs.map((el) => el.value.trim());
      const statusEl = form.querySelector(".form-status");
      const submitBtn = form.querySelector("button[type='submit']");

      if (supa && supa.isConfigured()) {
        if (submitBtn) submitBtn.disabled = true;
        formStatusKey = "contact.sending";
        if (statusEl) statusEl.textContent = t(formStatusKey);
        try {
          await supa.submitContactMessage({
            sender_name: name,
            sender_email: email,
            message,
            lang
          });
          form.reset();
          formSubmitted = false;
          inputs.forEach((el) => el.setAttribute("aria-invalid", "false"));
          formStatusKey = "contact.sent";
          if (statusEl) statusEl.textContent = t(formStatusKey);
        } catch {
          formStatusKey = "contact.sendError";
          if (statusEl) statusEl.textContent = t(formStatusKey);
        } finally {
          if (submitBtn) submitBtn.disabled = false;
        }
        return;
      }

      const subject = encodeURIComponent(`${t("contact.form")} — ${name}`);
      const body = encodeURIComponent(`${message}\n\n${name}\n${email}`);
      formStatusKey = "contact.draft";
      if (statusEl) statusEl.textContent = t(formStatusKey);
      location.href = `mailto:${site.profile.email}?subject=${subject}&body=${body}`;
    });
  }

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

  renderProfile();
  applyLanguage();
  syncFromSupabase();
})();
