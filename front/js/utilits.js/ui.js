// utils/ui.js

export class UIManager {
  /**
   * تنظیم منوی موبایل برای باز و بسته شدن سایدبار
   */
  static setupMobileMenu() {
    const mobileMenuBtn = document.getElementById("mobileMenuBtn");
    const sidebar       = document.querySelector(".desktop-sidebar");
    const overlay       = document.getElementById("mobileOverlay");

    if (mobileMenuBtn && sidebar && overlay) {
      // وقتی کاربر روی دکمه موبایل منو کلیک می‌کند
      mobileMenuBtn.addEventListener("click", () => {
        sidebar.classList.toggle("mobile-open");
        overlay.classList.toggle("hidden");
      });

      // وقتی روی پوشش (Overlay) کلیک می‌شود، منو بسته شود
      overlay.addEventListener("click", () => {
        sidebar.classList.remove("mobile-open");
        overlay.classList.add("hidden");
      });
    }
  }

  /**
   * وقتی از حالت موبایل خارج می‌شویم (عرض صفحه ≥ 768px)
   * منوی موبایل را ببند و Overlay را مخفی کن
   */
  static closeMobileMenu() {
    if (window.innerWidth < 768) {
      const sidebar = document.querySelector(".desktop-sidebar");
      const overlay = document.getElementById("mobileOverlay");
      if (sidebar) sidebar.classList.remove("mobile-open");
      if (overlay) overlay.classList.add("hidden");
    }
  }
}
