// ===================== DEVICE DETECTION =====================
// Detects real device type (phone vs desktop), not only viewport width,
// so the layout actually switches structure (sidebar <-> burger menu),
// not just scales visually.
(function detectDevice() {
  const ua = navigator.userAgent || navigator.vendor || window.opera;
  const isMobileUA = /android|iphone|ipad|ipod|blackberry|iemobile|opera mini|mobile/i.test(ua);

  function applyLayout() {
    const mobile = isMobileUA || window.innerWidth <= 820;
    document.body.classList.toggle("is-mobile", mobile);
  }

  applyLayout();
  window.addEventListener("resize", applyLayout);
})();

// ===================== MOBILE DRAWER (burger menu) =====================
(function drawerLogic() {
  const burgerBtn = document.getElementById("burgerBtn");
  const drawer = document.getElementById("drawer");
  const overlay = document.getElementById("drawerOverlay");
  if (!burgerBtn || !drawer || !overlay) return;

  function setState(open) {
    burgerBtn.classList.toggle("open", open);
    drawer.classList.toggle("open", open);
    overlay.classList.toggle("open", open);
    document.body.classList.toggle("drawer-open", open);
    document.documentElement.classList.toggle("drawer-open", open);
    burgerBtn.setAttribute("aria-expanded", open ? "true" : "false");
  }

  function toggleDrawer() {
    setState(!drawer.classList.contains("open"));
  }

  function closeDrawer() {
    setState(false);
  }

  burgerBtn.addEventListener("click", toggleDrawer);
  overlay.addEventListener("click", closeDrawer);

  document.querySelectorAll(".drawer-link").forEach((link) => {
    link.addEventListener("click", closeDrawer);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && drawer.classList.contains("open")) {
      closeDrawer();
      burgerBtn.focus();
    }
  });
})();

// ===================== BACK TO TOP =====================
(function backToTopLogic() {
  const btn = document.getElementById("toTop");
  if (!btn) return;

  let ticking = false;
  function update() {
    btn.classList.toggle("show", window.scrollY > 420);
    ticking = false;
  }
  window.addEventListener("scroll", function () {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(update);
    }
  }, { passive: true });
  btn.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  update();
})();

// ===================== SCROLL SPY (in-page menu highlight) =====================
(function scrollSpyLogic() {
  const links = Array.from(document.querySelectorAll('.sidebar a[href^="#"], .drawer a[href^="#"]'));
  if (!links.length) return;

  const ids = [];
  links.forEach(function (a) {
    const id = a.getAttribute("href").slice(1);
    if (id && ids.indexOf(id) === -1 && document.getElementById(id)) ids.push(id);
  });
  if (ids.length < 2) return;

  const sections = ids.map(function (id) { return document.getElementById(id); });
  let ticking = false;

  function update() {
    ticking = false;
    const probe = window.scrollY + window.innerHeight * 0.35;
    let currentId = sections[0].id;
    sections.forEach(function (sec) {
      if (sec.offsetTop <= probe) currentId = sec.id;
    });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
      currentId = sections[sections.length - 1].id;
    }
    links.forEach(function (a) {
      if (a.getAttribute("href") === "#" + currentId) {
        a.setAttribute("aria-current", "page");
      } else {
        a.removeAttribute("aria-current");
      }
    });
  }

  window.addEventListener("scroll", function () {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(update);
    }
  }, { passive: true });
  window.addEventListener("resize", update);
  update();
})();

// ===================== SCROLL REVEAL =====================
(function revealLogic() {
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!("IntersectionObserver" in window)) return;

  const targets = document.querySelectorAll(".reveal");
  if (!targets.length) return;

  targets.forEach(function (el) { el.classList.add("will-reveal"); });

  const observer = new IntersectionObserver(function (entries, obs) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        obs.unobserve(entry.target);
      }
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });

  targets.forEach(function (el) { observer.observe(el); });
})();

// ===================== COPY TELEGRAM USERNAME =====================
(function copyTelegramLogic() {
  const btn = document.getElementById("copyTelegram");
  const status = document.getElementById("copyStatus");
  if (!btn) return;

  const text = btn.getAttribute("data-copy") || "";
  let hideTimer = null;

  function show(message, isError) {
    if (!status) return;
    status.textContent = message;
    status.classList.toggle("error", !!isError);
    clearTimeout(hideTimer);
    hideTimer = setTimeout(function () { status.textContent = ""; }, 3000);
  }

  function fallbackCopy() {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (err) { ok = false; }
    document.body.removeChild(ta);
    show(ok ? "Ник скопирован: " + text : "Не удалось скопировать — выделите ник вручную", !ok);
  }

  btn.addEventListener("click", function () {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        show("Ник скопирован: " + text, false);
      }, fallbackCopy);
    } else {
      fallbackCopy();
    }
  });
})();

// ===================== FEEDBACK FORM =====================
(function feedbackFormLogic() {
  const form = document.getElementById("feedbackForm");
  if (!form) return;

  const email = document.getElementById("fbEmail");
  const message = document.getElementById("fbMessage");
  const submitBtn = document.getElementById("fbSubmit");
  const status = document.getElementById("fbStatus");
  const consent = document.getElementById("fbConsent");
  const counter = document.getElementById("fbCounter");
  const privacyDetails = document.getElementById("privacy");
  const privacyLink = document.getElementById("privacyLink");

  // Allowed email domains (Gmail, Yandex, Rambler and other common ones).
  // Edit this list to add/remove allowed providers.
  const ALLOWED_DOMAINS = [
    "gmail.com",
    "yandex.ru",
    "yandex.com",
    "ya.ru",
    "rambler.ru",
    "mail.ru",
    "bk.ru",
    "inbox.ru",
    "list.ru",
    "outlook.com",
    "hotmail.com",
    "icloud.com",
    "proton.me",
    "protonmail.com",
  ];

  // Known disposable / temporary mailbox services. They are already outside
  // ALLOWED_DOMAINS, but the check is kept explicit: if the allow-list is ever
  // widened (e.g. "any valid domain"), these will still be rejected.
  // Subdomains of listed domains (e.g. user.mailinator.com) are blocked too.
  const DISPOSABLE_DOMAINS = [
    "mailinator.com",
    "mailinator.net",
    "mailinator2.com",
    "nicegift.org",
    "notmailinator.com",
    "reallymymail.com",
    "tempmail.com",
    "tempmail.net",
    "tempmail.org",
    "temp-mail.org",
    "temp-mail.io",
    "temp-mail.ru",
    "tempmailo.com",
    "tempmailaddress.com",
    "tempr.email",
    "tempinbox.com",
    "tempail.com",
    "temporary-mail.net",
    "10minutemail.com",
    "10minutemail.net",
    "20minutemail.com",
    "minuteinbox.com",
    "guerrillamail.com",
    "guerrillamail.net",
    "guerrillamail.org",
    "guerrillamail.biz",
    "guerrillamail.de",
    "guerrillamail.info",
    "guerrillamailblock.com",
    "sharklasers.com",
    "grr.la",
    "pokemail.net",
    "spam4.me",
    "yopmail.com",
    "yopmail.fr",
    "yopmail.net",
    "yopmail.org",
    "throwawaymail.com",
    "throwaway.email",
    "trashmail.com",
    "trash-mail.com",
    "trashmail.de",
    "getnada.com",
    "nada.email",
    "dispostable.com",
    "maildrop.cc",
    "mailnesia.com",
    "mintemail.com",
    "fakeinbox.com",
    "spamgourmet.com",
    "mytemp.email",
    "discard.email",
    "mohmal.com",
    "burnermail.io",
    "33mail.com",
    "mailcatch.com",
    "emailondeck.com",
    "moakt.com",
    "luxusmail.org",
    "1secmail.com",
    "1secmail.org",
    "1secmail.net",
    "mailforspam.com",
    "shitmail.me",
    "mailsac.com",
    "inboxkitten.com",
    "mailpoof.com",
    "dropmail.me",
    "mail.tm",
    "burner.kiwi",
    "emailfake.com",
    "fakemailgenerator.com",
    "generator.email",
    "mail7.io",
    "anonbox.net",
    "tempmails.net",
    "disposablemail.com",
  ];

  // Only plain ASCII (Latin letters/digits/._%+-) is allowed in the local part,
  // and the whole address must match a standard email shape. This blocks
  // Cyrillic/other-script local parts (e.g. "почта@gmail.com") and obvious junk.
  const EMAIL_FORMAT_RE = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;

  function isLatinEmailShape(value) {
    return EMAIL_FORMAT_RE.test(value.trim());
  }

  function getDomain(value) {
    const parts = value.trim().toLowerCase().split("@");
    return parts.length === 2 ? parts[1] : "";
  }

  function isAllowedDomain(value) {
    const domain = getDomain(value);
    return ALLOWED_DOMAINS.includes(domain);
  }

  function isDisposableDomain(value) {
    const domain = getDomain(value);
    if (!domain) return false;
    return DISPOSABLE_DOMAINS.some(function (item) {
      return domain === item || domain.endsWith("." + item);
    });
  }

  function emailRejectionMessage(value) {
    if (!isLatinEmailShape(value)) {
      return "Email должен быть на латинице и в стандартном формате, например name@gmail.com";
    }
    if (isDisposableDomain(value)) {
      return "Одноразовые и временные почты не принимаются. Укажите постоянный почтовый ящик.";
    }
    return "Разрешены только почты: " + ALLOWED_DOMAINS.join(", ");
  }

  function updateCounter() {
    if (!counter) return;
    counter.textContent = "Символов: " + message.value.length;
  }

  function autoGrow() {
    message.style.height = "auto";
    const maxHeight = 420;
    message.style.height = Math.min(message.scrollHeight + 2, maxHeight) + "px";
  }

  // `preserveStatus` lets callers recompute the submit button's disabled state
  // (e.g. after a submit attempt finishes) without erasing a just-shown
  // success/error message from the submit itself.
  function validate(preserveStatus) {
    const raw = email.value.trim();
    const emailShapeOk = raw.length > 3 && raw.includes("@");
    const formatOk = emailShapeOk && isLatinEmailShape(raw);
    const domainOk = formatOk && isAllowedDomain(raw) && !isDisposableDomain(raw);
    const messageOk = message.value.trim().length > 0;
    const consentOk = !consent || consent.checked;

    if (!preserveStatus) {
      if (emailShapeOk && !formatOk) {
        status.textContent = "Email должен быть на латинице и в стандартном формате, например name@gmail.com";
        status.classList.add("error");
      } else if (formatOk && isDisposableDomain(raw)) {
        status.textContent = "Одноразовые и временные почты не принимаются. Укажите постоянный почтовый ящик.";
        status.classList.add("error");
      } else if (formatOk && !domainOk) {
        status.textContent = "Разрешены только почты: " + ALLOWED_DOMAINS.join(", ");
        status.classList.add("error");
      } else {
        status.textContent = "";
        status.classList.remove("error");
      }
    }

    submitBtn.disabled = !(domainOk && messageOk && consentOk);
  }

  // Combined check used before submission: correct Latin format AND an allowed domain
  // AND not a disposable mailbox provider.
  function isValidEmail(value) {
    return isLatinEmailShape(value) && !isDisposableDomain(value) && isAllowedDomain(value);
  }

  email.addEventListener("input", function () { validate(); });
  message.addEventListener("input", function () {
    validate();
    updateCounter();
    autoGrow();
  });
  if (consent) {
    consent.addEventListener("change", function () { validate(true); });
  }
  if (privacyDetails && privacyLink) {
    privacyLink.addEventListener("click", function () { privacyDetails.open = true; });
  }
  validate();
  updateCounter();

  // Formspree endpoint берётся из action формы (https://formspree.io/f/...).
  const endpoint = form.getAttribute("action") || "";
  const SUBMIT_TIMEOUT_MS = 15000;

  form.addEventListener("submit", async function (e) {
    e.preventDefault();

    if (!isValidEmail(email.value)) {
      status.textContent = emailRejectionMessage(email.value);
      status.classList.add("error");
      return;
    }

    if (consent && !consent.checked) {
      status.textContent = "Подтвердите согласие на обработку персональных данных.";
      status.classList.add("error");
      return;
    }

    submitBtn.disabled = true;
    status.textContent = "Отправка...";
    status.classList.remove("error");

    const controller = new AbortController();
    const timer = setTimeout(function () { controller.abort(); }, SUBMIT_TIMEOUT_MS);

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          email: email.value.trim(),
          message: message.value.trim(),
          consent: "Согласие на обработку персональных данных получено",
          _subject: "Новое обращение с сайта ASCA",
        }),
        signal: controller.signal,
      });
      const data = await res.json().catch(function () { return {}; });

      if (res.ok) {
        status.textContent = "Спасибо! Ваше обращение отправлено.";
        status.classList.remove("error");
        form.reset();
        updateCounter();
        message.style.height = "";
      } else {
        const detail = Array.isArray(data.errors) && data.errors.length
          ? data.errors.map(function (item) { return item && item.message; }).filter(Boolean).join("; ")
          : "";
        status.textContent = detail || "Не удалось отправить. Попробуйте позже.";
        status.classList.add("error");
      }
    } catch (err) {
      status.textContent = err && err.name === "AbortError"
        ? "Сервер не ответил. Попробуйте ещё раз позже."
        : "Ошибка сети. Попробуйте позже.";
      status.classList.add("error");
    } finally {
      clearTimeout(timer);
      // preserveStatus=true: только пересчитываем disabled кнопки, не стирая статус.
      validate(true);
    }
  });
})();

// ===================== PWA: SERVICE WORKER =====================
(function serviceWorkerLogic() {
  if (!("serviceWorker" in navigator)) return;
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("/sw.js").catch(function () {});
  });
})();
