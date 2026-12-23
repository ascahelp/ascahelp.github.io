// ===================== DEVICE DETECTION =====================
// Detects real device type (phone vs desktop), not only viewport width,
// so the layout actually switches structure (sidebar <-> burger menu),
// not just scales visually.
(function detectDevice() {
  const ua = navigator.userAgent || navigator.vendor || window.opera;
  const isMobileUA = /android|iphone|ipad|ipod|blackberry|iemobile|opera mini|mobile/i.test(ua);
  const isSmallScreen = window.innerWidth <= 820;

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

  function toggleDrawer() {
    burgerBtn.classList.toggle("open");
    drawer.classList.toggle("open");
    overlay.classList.toggle("open");
  }

  function closeDrawer() {
    burgerBtn.classList.remove("open");
    drawer.classList.remove("open");
    overlay.classList.remove("open");
  }

  burgerBtn.addEventListener("click", toggleDrawer);
  overlay.addEventListener("click", closeDrawer);

  document.querySelectorAll(".drawer-link").forEach((link) => {
    link.addEventListener("click", closeDrawer);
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

  // `preserveStatus` lets callers recompute the submit button's disabled state
  // (e.g. after a submit attempt finishes) without erasing a just-shown
  // success/error message from the submit itself.
  function validate(preserveStatus) {
    const raw = email.value.trim();
    const emailShapeOk = raw.length > 3 && raw.includes("@");
    const formatOk = emailShapeOk && isLatinEmailShape(raw);
    const domainOk = formatOk && isAllowedDomain(raw);
    const messageOk = message.value.trim().length > 0;

    if (!preserveStatus) {
      if (emailShapeOk && !formatOk) {
        status.textContent = "Email должен быть на латинице и в стандартном формате, например name@gmail.com";
        status.classList.add("error");
      } else if (formatOk && !domainOk) {
        status.textContent = "Разрешены только почты: " + ALLOWED_DOMAINS.join(", ");
        status.classList.add("error");
      } else {
        status.textContent = "";
        status.classList.remove("error");
      }
    }

    submitBtn.disabled = !(domainOk && messageOk);
  }

  // Combined check used before submission: correct Latin format AND an allowed domain.
  function isValidEmail(value) {
    return isLatinEmailShape(value) && isAllowedDomain(value);
  }

  email.addEventListener("input", function () { validate(); });
  message.addEventListener("input", function () { validate(); });
  validate();

  const workerUrl = form.dataset.workerUrl || "";
  const workerConfigured = workerUrl && !workerUrl.includes("YOUR-SUBDOMAIN");

  if (workerConfigured) {
    // Preferred path: server-side validated submission through the Cloudflare Worker.
    // The Worker re-checks the email domain itself, so a direct/bypassed request
    // (skipping this page entirely) still gets rejected server-side.
    form.addEventListener("submit", async function (e) {
      e.preventDefault();

      if (!isValidEmail(email.value)) {
        status.textContent = isLatinEmailShape(email.value)
          ? "Разрешены только почты: " + ALLOWED_DOMAINS.join(", ")
          : "Email должен быть на латинице и в стандартном формате, например name@gmail.com";
        status.classList.add("error");
        return;
      }

      submitBtn.disabled = true;
      status.textContent = "Отправка...";
      status.classList.remove("error");

      try {
        const res = await fetch(workerUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: email.value.trim(),
            message: message.value.trim(),
          }),
        });
        const data = await res.json().catch(() => ({}));

        if (res.ok && data.ok) {
          status.textContent = "Спасибо! Ваше обращение отправлено.";
          status.classList.remove("error");
          form.reset();
        } else {
          status.textContent = data.error || "Не удалось отправить. Попробуйте позже.";
          status.classList.add("error");
        }
      } catch (err) {
        status.textContent = "Ошибка сети. Попробуйте позже.";
        status.classList.add("error");
      } finally {
        // preserveStatus=true: only recompute the submit button's disabled state,
        // without wiping the success/error message we just set above.
        validate(true);
      }
    });
  } else {
    // Fallback path (used until the Cloudflare Worker URL above is configured):
    // native HTML form submission straight to FormSubmit, protected only by the
    // client-side check above (bypassable by a direct request, see cloudflare-worker/).
    form.addEventListener("submit", function (e) {
      if (!isValidEmail(email.value)) {
        e.preventDefault();
        status.textContent = isLatinEmailShape(email.value)
          ? "Разрешены только почты: " + ALLOWED_DOMAINS.join(", ")
          : "Email должен быть на латинице и в стандартном формате, например name@gmail.com";
        status.classList.add("error");
        return;
      }
      status.textContent = "Отправка...";
      status.classList.remove("error");
      // Native form submission proceeds to formsubmit.co (no preventDefault).
    });
  }
})();

