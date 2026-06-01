function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());
}

function setError(id, message) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = message || "";
}

function setNotice(kind, message) {
  const el = document.getElementById("formNotice");
  if (!el) return;
  el.className = `notice ${kind === "success" ? "notice-success" : "notice-danger"}`;
  el.textContent = message;
  el.style.display = "block";
}

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("contactForm");
  if (!form) return;

  const name = document.getElementById("name");
  const email = document.getElementById("email");
  const message = document.getElementById("message");
  const submit = document.getElementById("submitBtn");

  const validate = () => {
    let ok = true;
    setError("nameError", "");
    setError("emailError", "");
    setError("messageError", "");

    if (!name || String(name.value || "").trim().length < 2) {
      setError("nameError", "الاسم مطلوب (حرفان على الأقل).");
      ok = false;
    }

    if (!email || !isEmail(email.value)) {
      setError("emailError", "يرجى إدخال بريد إلكتروني صحيح.");
      ok = false;
    }

    if (!message || String(message.value || "").trim().length < 10) {
      setError("messageError", "الرسالة مطلوبة (10 أحرف على الأقل).");
      ok = false;
    }

    return ok;
  };

  ["input", "blur"].forEach((evt) => {
    [name, email, message].filter(Boolean).forEach((el) => el.addEventListener(evt, validate));
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const ok = validate();
    if (!ok) {
      setNotice("danger", "يرجى تصحيح الأخطاء قبل الإرسال.");
      return;
    }

    if (submit) {
      submit.disabled = true;
      submit.textContent = "جارٍ الإرسال…";
    }

    try {
      await new Promise((r) => setTimeout(r, 650));
      form.reset();
      setNotice("success", "تم استلام رسالتك بنجاح. سنعود إليك قريباً.");
    } catch {
      setNotice("danger", "حدث خطأ غير متوقع. حاول مرة أخرى.");
    } finally {
      if (submit) {
        submit.disabled = false;
        submit.textContent = "إرسال الرسالة";
      }
    }
  });
});

