
/**
 * User Management Module
 * مدیریت کاربران و پروفایل
 */

class UserManager {
    constructor() {
      this.token = localStorage.getItem("accessToken");
      this.baseURL = window.BASE_URL || BASE_URL;
      this.init();
    }
  /**
   * Initialize user manager
   */
  init() {
    if (!this.token) {
      this.redirectToLogin();
      return;
    }

    this.setupEventListeners();
    this.setupTabNavigation();
  }

  /**
   * Redirect to login page
   */
  redirectToLogin() {
    window.location.href = "login.html";
  }

  /**
   * Setup event listeners
   */
  setupEventListeners() {
    // Profile button
    const profileBtn = document.getElementById("profileBtn");
    if (profileBtn) {
      profileBtn.addEventListener("click", () => this.openProfileModal());
    }

    // Profile modal close buttons
    const closeProfileBtn = document.getElementById("closeProfileBtn");
    if (closeProfileBtn) {
      closeProfileBtn.addEventListener("click", () => this.closeProfileModal());
    }

    // Profile modal overlay click
    const profileModal = document.getElementById("profileModal");
    if (profileModal) {
      profileModal.addEventListener("click", (e) => {
        if (e.target === profileModal) {
          this.closeProfileModal();
        }
      });
    }

    // Profile form submission
    const profileForm = document.getElementById("profileForm");
    if (profileForm) {
      profileForm.addEventListener("submit", (e) => this.handleProfileUpdate(e));
    }

    // Logout button
    const logoutBtn = document.getElementById("logoutBtn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", () => this.handleLogout());
    }
  }

  /**
   * Setup tab navigation
   */
  setupTabNavigation() {
    const tabs = document.querySelectorAll(".tab-btn");
    const pages = document.querySelectorAll(".page");

    tabs.forEach(tab => {
      tab.addEventListener("click", () => {
        // Remove active class from all tabs
        tabs.forEach(t => {
          t.classList.remove("active-tab");
          t.classList.add("text-yellow-700");
        });

        // Hide all pages
        pages.forEach(p => p.classList.add("hidden"));

        // Activate clicked tab
        tab.classList.add("active-tab");
        tab.classList.remove("text-yellow-700");

        // Show target page
        const targetId = tab.getAttribute("data-target");
        if (targetId) {
          const targetPage = document.getElementById(targetId);
          if (targetPage) {
            targetPage.classList.remove("hidden");
          }
        }

        // Close mobile menu if open
        this.closeMobileMenu();
      });
    });
  }

  /**
   * Close mobile menu
   */
  closeMobileMenu() {
    if (window.innerWidth < 768) {
      const sidebar = document.querySelector(".desktop-sidebar");
      const overlay = document.getElementById("mobileOverlay");
      
      if (sidebar) sidebar.classList.remove("mobile-open");
      if (overlay) overlay.classList.add("hidden");
    }
  }

  /**
   * Open profile modal
   */
  async openProfileModal() {
    const modal = document.getElementById("profileModal");
    const resultDiv = document.getElementById("updateUserResult");

    if (!modal) return;

    // Clear previous results
    if (resultDiv) {
      resultDiv.classList.add("hidden");
      resultDiv.textContent = "";
    }

    // Show modal
    modal.classList.remove("hidden");
    modal.classList.add("flex");

    // Load user data
    await this.loadUserProfile();
  }

  /**
   * Close profile modal
   */
  closeProfileModal() {
    const modal = document.getElementById("profileModal");
    if (modal) {
      modal.classList.add("hidden");
      modal.classList.remove("flex");
    }
  }

  /**
   * Load user profile data
   */
  async loadUserProfile() {
    const resultDiv = document.getElementById("updateUserResult");
    const usernameInput = document.getElementById("profileUsername");
    const emailInput = document.getElementById("profileEmail");

    try {
      const response = await this.makeRequest("/users/me", {
        method: "GET"
      });

      if (response.success) {
        const userData = response.data;
        
        if (usernameInput) usernameInput.value = userData.username || "";
        if (emailInput) emailInput.value = userData.email || "";
      } else {
        throw new Error(response.message || "خطا در دریافت اطلاعات");
      }
    } catch (error) {
      console.error("Error loading user profile:", error);
      this.showResult(resultDiv, `خطا در دریافت اطلاعات: ${error.message}`, "error");
    }
  }

  /**
   * Handle profile update
   */
  async handleProfileUpdate(event) {
    event.preventDefault();
    
    const resultDiv = document.getElementById("updateUserResult");
    const form = event.target;
    
    // Show loading state
    this.showResult(resultDiv, "در حال بروزرسانی...", "loading");

    try {
      const formData = new FormData(form);
      const updateData = {};

      // Build update object
      for (let [key, value] of formData.entries()) {
        const trimmedValue = value.trim();
        if (trimmedValue) {
          updateData[key] = trimmedValue;
        }
      }

      // Validate data
      if (Object.keys(updateData).length === 0) {
        throw new Error("لطفاً حداقل یک فیلد را پر کنید");
      }

      // Send update request
      const response = await this.makeRequest("/users/me", {
        method: "PUT",
        body: JSON.stringify(updateData)
      });

      if (response.success) {
        this.showResult(resultDiv, "✅ پروفایل با موفقیت بروزرسانی شد", "success");
        this.showToast("پروفایل با موفقیت بروزرسانی شد", "success");
        
        // Close modal after delay
        setTimeout(() => {
          this.closeProfileModal();
        }, 2000);
      } else {
        throw new Error(response.message || "خطا در بروزرسانی");
      }
    } catch (error) {
      console.error("Error updating profile:", error);
      this.showResult(resultDiv, `❌ خطا: ${error.message}`, "error");
      this.showToast("خطا در بروزرسانی پروفایل", "error");
    }
  }

  /**
   * Handle logout
   */
  handleLogout() {
    // Clear token
    localStorage.removeItem("accessToken");
    
    // Show success message
    this.showToast("با موفقیت خارج شدید", "success");
    
    // Redirect after delay
    setTimeout(() => {
      this.redirectToLogin();
    }, 1500);
  }

  /**
   * Make HTTP request
   */
  async makeRequest(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    
    const defaultOptions = {
      headers: {
        "Authorization": `Bearer ${this.token}`,
        "Content-Type": "application/json",
        ...options.headers
      }
    };

    const finalOptions = { ...defaultOptions, ...options };

    try {
      const response = await fetch(url, finalOptions);
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || response.statusText);
      }

      const data = await response.json();
      return { success: true, data };
    } catch (error) {
      console.error(`Request failed for ${endpoint}:`, error);
      return { success: false, message: error.message };
    }
  }

  /**
   * Show result message - Updated for yellow theme
   */
  showResult(element, message, type = "info") {
    if (!element) return;

    element.textContent = message;
    element.classList.remove("hidden");

    // Set colors based on type for yellow theme
    switch (type) {
      case "success":
        element.style.color = "#166534"; // green-800
        element.style.backgroundColor = "#dcfce7"; // green-100
        element.style.borderColor = "#16a34a"; // green-600
        break;
      case "error":
        element.style.color = "#991b1b"; // red-800
        element.style.backgroundColor = "#fee2e2"; // red-100
        element.style.borderColor = "#dc2626"; // red-600
        break;
      case "loading":
        element.style.color = "#d97706"; // yellow-600 
        element.style.backgroundColor = "#fef3c7"; // yellow-100
        element.style.borderColor = "#f59e0b"; // yellow-500
        break;
      default:
        element.style.color = "#78350f"; // yellow-800
        element.style.backgroundColor = "#fef3c7"; // yellow-100
        element.style.borderColor = "#f59e0b"; // yellow-500
    }

    // Add border
    element.style.border = "1px solid";
  }

  /**
   * Show toast notification - Updated for yellow theme
   */
  showToast(message, type = "success") {
    // Use global showToast if available, otherwise use local implementation
    if (window.showToast && typeof window.showToast === 'function') {
      window.showToast(message, type);
      return;
    }

    const toast = document.getElementById("toast");
    if (!toast) return;

    toast.textContent = message;
    toast.className = "px-6 py-4 rounded-2xl font-semibold shadow-2xl backdrop-blur-md";

    // Set background based on type for yellow theme
    if (type === "success") {
      toast.style.background = "linear-gradient(135deg, #f59e0b, #d97706)";
      toast.style.color = "white";
      toast.style.border = "1px solid rgba(217, 119, 6, 0.5)";
    } else if (type === "error") {
      toast.style.background = "linear-gradient(135deg, #ef4444, #dc2626)";
      toast.style.color = "white";
      toast.style.border = "1px solid rgba(220, 38, 38, 0.5)";
    } else {
      toast.style.background = "linear-gradient(135deg, #fbbf24, #f59e0b)";
      toast.style.color = "white";
      toast.style.border = "1px solid rgba(245, 158, 11, 0.5)";
    }

    // Show toast
    toast.classList.remove("hidden");
    toast.style.opacity = "1";
    toast.style.transform = "translateY(0)";

    // Hide after delay
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(-10px)";
      setTimeout(() => {
        toast.classList.add("hidden");
      }, 400);
    }, 4000);
  }

  /**
   * Get current user data
   */
  async getCurrentUser() {
    const response = await this.makeRequest("/users/me");
    return response.success ? response.data : null;
  }

  /**
   * Update user preferences
   */
  async updatePreferences(preferences) {
    return await this.makeRequest("/users/preferences", {
      method: "PUT",
      body: JSON.stringify(preferences)
    });
  }

  /**
   * Change password
   */
  async changePassword(currentPassword, newPassword) {
    return await this.makeRequest("/users/change-password", {
      method: "POST",
      body: JSON.stringify({
        current_password: currentPassword,
        new_password: newPassword
      })
    });
  }

  /**
   * Delete user account
   */
  async deleteAccount(password) {
    return await this.makeRequest("/users/me", {
      method: "DELETE",
      body: JSON.stringify({ password })
    });
  }
}

// Session Management
class SessionManager {
  constructor(userManager) {
    this.userManager = userManager;
    this.sessions = [];
    this.currentSession = null;
  }

  /**
   * Create new session
   */
  async createSession(title, model = "gpt-4o") {
    
    const response = await this.userManager.makeRequest("/chat/sessions", {
      method: "POST",
      body: JSON.stringify({ title, model })
    });

    if (response.success) {
      const newSession = response.data;
      this.sessions.unshift(newSession);
      return newSession;
    }

    throw new Error(response.message || "خطا در ایجاد جلسه");
  }

  /**
   * Get user sessions
   */
  async getSessions(limit = 50) {
    const response = await this.userManager.makeRequest(`/chat/sessions?limit=${limit}`);
    
    if (response.success) {
      this.sessions = response.data.sessions || response.data || [];
      return this.sessions;
    }

    throw new Error(response.message || "خطا در دریافت جلسات");
  }

  /**
   * Delete session
   */
  async deleteSession(sessionId) {
    const response = await this.userManager.makeRequest(`/chat/sessions/${sessionId}`, {
      method: "DELETE"
    });

    if (response.success) {
      this.sessions = this.sessions.filter(s => s.id !== sessionId);
      return true;
    }

    throw new Error(response.message || "خطا در حذف جلسه");
  }

  /**
   * Update session
   */
  async updateSession(sessionId, updates) {
    const response = await this.userManager.makeRequest(`/chat/sessions/${sessionId}`, {
      method: "PUT",
      body: JSON.stringify(updates)
    });

    if (response.success) {
      const updatedSession = response.data;
      const index = this.sessions.findIndex(s => s.id === sessionId);
      if (index !== -1) {
        this.sessions[index] = updatedSession;
      }
      return updatedSession;
    }

    throw new Error(response.message || "خطا در بروزرسانی جلسه");
  }

  /**
   * Set current session
   */
  setCurrentSession(sessionId) {
    this.currentSession = this.sessions.find(s => s.id === sessionId) || null;
    return this.currentSession;
  }

  /**
   * Get current session
   */
  getCurrentSession() {
    return this.currentSession;
  }
}

// Initialize when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  // Initialize user manager
  window.userManager = new UserManager();
  window.sessionManager = new SessionManager(window.userManager);

  // Make toast function globally available if not already set
  if (!window.showToast) {
    window.showToast = (message, type) => {
      window.userManager.showToast(message, type);
    };
  }

  // Welcome message
  setTimeout(() => {
    window.showToast("خوش آمدید! سامانه آماده استفاده است", "success");
  }, 1000);
});

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { UserManager, SessionManager };
}
