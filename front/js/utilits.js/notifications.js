// utils/notifications.js
export function showToast(message, type = "success") {
  const toast = document.getElementById("toast");
  if (!toast) return;
  // تنظیم استایل بر اساس type...
  toast.textContent = message;
  // انیمیشن ورود و خروج
}
