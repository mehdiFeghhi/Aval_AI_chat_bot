const formRegister = document.getElementById("formRegister");
const formLogin = document.getElementById("formLogin");

function showToast(message, type = "info") {
  const toast = document.getElementById("toast");
  toast.textContent = message;

  // رنگ‌بندی بر اساس نوع
  if (type === "success") {
    toast.style.backgroundColor = "#28a745";
  } else if (type === "error") {
    toast.style.backgroundColor = "#dc3545";
  } else {
    toast.style.backgroundColor = "#333";
  }

  toast.classList.remove("hidden");
  toast.classList.add("show");

  // بعد از 3 ثانیه پنهان کن
  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => {
      toast.classList.add("hidden");
    }, 300);
  }, 3000);
}

if (formRegister) {
  formRegister.addEventListener("submit", async (e) => {
    e.preventDefault();
    showToast("در حال ثبت‌نام...", "info");

    const formData = new FormData(formRegister);
    const body = {};
    for (let [key, value] of formData.entries()) {
      body[key] = value.trim();
    }

    try {
      const res = await fetch(`${BASE_URL}/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(errorText || res.statusText);
      }

      await res.json();
      showToast("ثبت‌نام موفق بود ✅", "success");

      setTimeout(() => {
        window.location.href = "login.html";
      }, 1000);

    } catch (err) {
      showToast("خطا در ثبت‌نام ❌: " + err.message, "error");
    }
  });
}

if (formLogin) {
  formLogin.addEventListener("submit", async (e) => {
    e.preventDefault();
    showToast("در حال ورود...", "info");

    const formData = new FormData(formLogin);
    const body = new URLSearchParams();
    body.append("username", formData.get("username").trim());
    body.append("password", formData.get("password").trim());

    try {
      const res = await fetch(`${BASE_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded"
        },
        body: body.toString()
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(errorText || res.statusText);
      }

      const data = await res.json();
      if (!data.access_token) {
        throw new Error("توکن دریافت نشد.");
      }

      localStorage.setItem("accessToken", data.access_token);
      showToast("ورود موفق ✅", "success");

      setTimeout(() => {
        window.location.href = "index.html";
      }, 1000);

    } catch (err) {
      showToast("خطا در ورود ❌: " + err.message, "error");
    }
  });
}
