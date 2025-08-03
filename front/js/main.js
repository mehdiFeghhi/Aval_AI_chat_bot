/**
 * Main Application Module
 * ماژول اصلی برنامه
 */

class AppManager {
  constructor() {
    this.isInitialized = false;
    this.config = {
      baseURL: "https://api.example.com",
      version: "1.0.0",
      appName: "سامانه چت AI",
      maxRetries: 3,
      timeout: 30000
    };
    
    this.init();
  }

  /**
   * Initialize application
   */
  async init() {
    try {
      await this.checkAuthentication();
      this.setupGlobalConfig();
      this.setupGlobalEventListeners();
      this.setupPerformanceMonitoring();
      this.setupErrorHandling();
      this.initializeModules();
      
      this.isInitialized = true;
      console.log("✅ Application initialized successfully");
    } catch (error) {
      console.error("❌ Failed to initialize application:", error);
      this.handleInitializationError(error);
    }
  }

  /**
   * Check user authentication
   */
  async checkAuthentication() {
    const token = localStorage.getItem("accessToken");
    
    if (!token) {
      this.redirectToLogin();
      throw new Error("No authentication token found");
    }

    // Validate token
    try {
      const response = await fetch(`${this.config.baseURL}/auth/validate`, {
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });

      if (!response.ok) {
        localStorage.removeItem("accessToken");
        this.redirectToLogin();
        throw new Error("Invalid authentication token");
      }

      return true;
    } catch (error) {
      console.warn("Token validation failed:", error);
      // Continue with existing token for now
      return true;
    }
  }

  /**
   * Setup global configuration
   */
  setupGlobalConfig() {
    // Make base URL globally available
    window.BASE_URL = this.config.baseURL;
    
    // Setup global app config
    window.APP_CONFIG = {
      ...this.config,
      isProduction: location.hostname !== 'localhost',
      isMobile: window.innerWidth < 768,
      language: 'fa',
      theme: localStorage.getItem('theme') || 'light'
    };

    // Setup global utilities
    window.utils = {
      formatDate: this.formatDate,
      escapeHtml: this.escapeHtml,
      debounce: this.debounce,
      throttle: this.throttle,
      generateId: this.generateId
    };
  }

  /**
   * Setup global event listeners
   */
  setupGlobalEventListeners() {
    // Window resize handler
    let resizeTimeout;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(() => {
        this.handleWindowResize();
      }, 150);
    });

    // Online/offline status
    window.addEventListener('online', () => {
      this.handleOnlineStatus(true);
    });

    window.addEventListener('offline', () => {
      this.handleOnlineStatus(false);
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      this.handleGlobalKeydown(e);
    });

    // Page visibility change
    document.addEventListener('visibilitychange', () => {
      this.handleVisibilityChange();
    });

    // Before unload
    window.addEventListener('beforeunload', (e) => {
      this.handleBeforeUnload(e);
    });
  }

  /**
   * Setup performance monitoring
   */
  setupPerformanceMonitoring() {
    // Monitor page load time
    window.addEventListener('load', () => {
      const loadTime = performance.now();
      console.log(`📊 Page loaded in ${Math.round(loadTime)}ms`);
    });

    // Monitor memory usage (if available)
    if ('memory' in performance) {
      setInterval(() => {
        const memory = performance.memory;
        const usedMB = Math.round(memory.usedJSHeapSize / 1048576);
        const totalMB = Math.round(memory.totalJSHeapSize / 1048576);
        
        // Log warning if memory usage is high
        if (usedMB > 100) {
          console.warn(`⚠️ High memory usage: ${usedMB}MB / ${totalMB}MB`);
        }
      }, 60000); // Check every minute
    }
  }

  /**
   * Setup global error handling
   */
  setupErrorHandling() {
    // Unhandled errors
    window.addEventListener('error', (e) => {
      console.error('Global error:', e.error);
      this.reportError(e.error, 'global');
    });

    // Unhandled promise rejections
    window.addEventListener('unhandledrejection', (e) => {
      console.error('Unhandled promise rejection:', e.reason);
      this.reportError(e.reason, 'promise');
      e.preventDefault(); // Prevent default browser error page
    });
  }

  /**
   * Initialize modules
   */
  initializeModules() {
    // The modules will initialize themselves when their scripts load
    // This method can be used for module coordination if needed
    
    console.log("🔧 Initializing application modules...");
    
    // Wait for modules to be ready
    this.waitForModules();
  }

  /**
   * Wait for modules to be ready
   */
  async waitForModules() {
    const maxWait = 5000; // 5 seconds
    const startTime = Date.now();
    
    const checkModules = () => {
      if (window.userManager && window.chatManager) {
        console.log("✅ All modules loaded successfully");
        this.onModulesReady();
        return true;
      }
      
      if (Date.now() - startTime > maxWait) {
        console.warn("⚠️ Modules loading timeout");
        return false;
      }
      
      setTimeout(checkModules, 100);
      return false;
    };
    
    checkModules();
  }

  /**
   * Called when all modules are ready
   */
  onModulesReady() {
    // Setup inter-module communication
    this.setupModuleCommunication();
    
    // Setup app-level features
    this.setupAppFeatures();
    
    // Show welcome message
    setTimeout(() => {
      if (window.showToast) {
        window.showToast("سامانه با موفقیت راه‌اندازی شد", "success");
      }
    }, 1000);
  }

  /**
   * Setup communication between modules
   */
  setupModuleCommunication() {
    // Create global event bus
    window.eventBus = {
      events: {},
      
      on(event, callback) {
        if (!this.events[event]) {
          this.events[event] = [];
        }
        this.events[event].push(callback);
      },
      
      emit(event, data) {
        if (this.events[event]) {
          this.events[event].forEach(callback => {
            try {
              callback(data);
            } catch (error) {
              console.error(`Error in event handler for ${event}:`, error);
            }
          });
        }
      },
      
      off(event, callback) {
        if (this.events[event]) {
          this.events[event] = this.events[event].filter(cb => cb !== callback);
        }
      }
    };

    // Setup common events
    window.eventBus.on('session.created', (session) => {
      console.log('New session created:', session);
    });

    window.eventBus.on('message.sent', (message) => {
      console.log('Message sent:', message);
    });

    window.eventBus.on('user.updated', (user) => {
      console.log('User updated:', user);
    });
  }

  /**
   * Setup app-level features
   */
  setupAppFeatures() {
    // Theme management
    this.setupThemeManagement();
    
    // Accessibility features
    this.setupAccessibility();
    
    // Progressive Web App features
    this.setupPWAFeatures();
    
    // Analytics (if needed)
    this.setupAnalytics();
  }

  /**
   * Setup theme management
   */
  setupThemeManagement() {
    const savedTheme = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    const theme = savedTheme || (prefersDark ? 'dark' : 'light');
    this.setTheme(theme);

    // Listen for system theme changes
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      if (!localStorage.getItem('theme')) {
        this.setTheme(e.matches ? 'dark' : 'light');
      }
    });
  }

  /**
   * Set application theme
   */
  setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
    window.APP_CONFIG.theme = theme;
  }

  /**
   * Setup accessibility features
   */
  setupAccessibility() {
    // Skip links for keyboard navigation
    this.addSkipLinks();
    
    // ARIA live regions for dynamic content
    this.setupLiveRegions();
    
    // Focus management
    this.setupFocusManagement();
    
    // High contrast mode detection
    this.setupHighContrastMode();
    
    // Reduced motion detection
    this.setupReducedMotion();
  }

  /**
   * Add skip links for keyboard navigation
   */
  addSkipLinks() {
    const skipLink = document.createElement('a');
    skipLink.href = '#main-content';
    skipLink.textContent = 'رفتن به محتوای اصلی';
    skipLink.className = 'skip-link sr-only focus:not-sr-only focus:absolute focus:top-0 focus:left-0 bg-blue-600 text-white p-2 rounded-md z-50';
    
    document.body.insertBefore(skipLink, document.body.firstChild);
    
    // Add main content id if it doesn't exist
    const mainContent = document.querySelector('main');
    if (mainContent && !mainContent.id) {
      mainContent.id = 'main-content';
    }
  }

  /**
   * Setup ARIA live regions
   */
  setupLiveRegions() {
    // Create live region for announcements
    const liveRegion = document.createElement('div');
    liveRegion.setAttribute('aria-live', 'polite');
    liveRegion.setAttribute('aria-atomic', 'true');
    liveRegion.className = 'sr-only';
    liveRegion.id = 'live-region';
    document.body.appendChild(liveRegion);

    // Global function to announce to screen readers
    window.announceToScreenReader = (message) => {
      const liveRegion = document.getElementById('live-region');
      if (liveRegion) {
        liveRegion.textContent = message;
        
        // Clear after a delay to allow re-announcements
        setTimeout(() => {
          liveRegion.textContent = '';
        }, 2000);
      }
    };
  }

  /**
   * Setup focus management
   */
  setupFocusManagement() {
    // Track focus for modals and drawers
    let lastFocusedElement = null;
    
    window.focusManager = {
      saveFocus() {
        lastFocusedElement = document.activeElement;
      },
      
      restoreFocus() {
        if (lastFocusedElement && lastFocusedElement.focus) {
          lastFocusedElement.focus();
        }
      },
      
      trapFocus(container) {
        const focusableElements = container.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        
        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];
        
        const handleKeyDown = (e) => {
          if (e.key === 'Tab') {
            if (e.shiftKey) {
              if (document.activeElement === firstElement) {
                e.preventDefault();
                lastElement.focus();
              }
            } else {
              if (document.activeElement === lastElement) {
                e.preventDefault();
                firstElement.focus();
              }
            }
          }
          
          if (e.key === 'Escape') {
            container.dispatchEvent(new CustomEvent('close-modal'));
          }
        };
        
        container.addEventListener('keydown', handleKeyDown);
        
        // Focus first element
        if (firstElement) {
          firstElement.focus();
        }
        
        return () => {
          container.removeEventListener('keydown', handleKeyDown);
        };
      }
    };
  }

  /**
   * Setup high contrast mode detection
   */
  setupHighContrastMode() {
    const highContrastQuery = window.matchMedia('(prefers-contrast: high)');
    
    const handleHighContrast = (e) => {
      document.documentElement.classList.toggle('high-contrast', e.matches);
    };
    
    handleHighContrast(highContrastQuery);
    highContrastQuery.addEventListener('change', handleHighContrast);
  }

  /**
   * Setup reduced motion detection
   */
  setupReducedMotion() {
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    
    const handleReducedMotion = (e) => {
      document.documentElement.classList.toggle('reduced-motion', e.matches);
      
      if (e.matches) {
        // Disable animations and transitions
        const style = document.createElement('style');
        style.textContent = `
          *, *::before, *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
          }
        `;
        document.head.appendChild(style);
      }
    };
    
    handleReducedMotion(reducedMotionQuery);
    reducedMotionQuery.addEventListener('change', handleReducedMotion);
  }

  /**
   * Setup Progressive Web App features
   */
  setupPWAFeatures() {
    // Service worker registration
    this.registerServiceWorker();
    
    // Install prompt handling
    this.setupInstallPrompt();
    
    // Offline handling
    this.setupOfflineHandling();
    
    // Background sync (if supported)
    this.setupBackgroundSync();
  }

  /**
   * Register service worker
   */
  async registerServiceWorker() {
    if ('serviceWorker' in navigator && window.APP_CONFIG.isProduction) {
      try {
        const registration = await navigator.serviceWorker.register('/sw.js');
        console.log('✅ Service Worker registered:', registration);
        
        // Listen for updates
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              // New version available
              this.showUpdateNotification();
            }
          });
        });
      } catch (error) {
        console.warn('❌ Service Worker registration failed:', error);
      }
    }
  }

  /**
   * Setup install prompt
   */
  setupInstallPrompt() {
    let deferredPrompt = null;
    
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      
      // Show custom install button
      this.showInstallButton(deferredPrompt);
    });
    
    window.addEventListener('appinstalled', () => {
      console.log('✅ App installed successfully');
      deferredPrompt = null;
      this.hideInstallButton();
    });
  }

  /**
   * Show install button
   */
  showInstallButton(deferredPrompt) {
    const installBtn = document.createElement('button');
    installBtn.innerHTML = `
      <svg class="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v12m0 0l-4-4m4 4l4-4M3 17v2a2 2 0 002 2h14a2 2 0 002-2v-2"/>
      </svg>
      نصب اپلیکیشن
    `;
    installBtn.className = 'fixed bottom-4 left-4 bg-blue-600 text-white px-4 py-2 rounded-lg shadow-lg hover:bg-blue-700 transition-all z-50 flex items-center';
    installBtn.id = 'install-btn';
    
    installBtn.addEventListener('click', async () => {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        
        if (choice.outcome === 'accepted') {
          console.log('✅ User accepted install prompt');
        } else {
          console.log('❌ User dismissed install prompt');
        }
        
        deferredPrompt = null;
        this.hideInstallButton();
      }
    });
    
    document.body.appendChild(installBtn);
  }

  /**
   * Hide install button
   */
  hideInstallButton() {
    const installBtn = document.getElementById('install-btn');
    if (installBtn) {
      installBtn.remove();
    }
  }

  /**
   * Setup offline handling
   */
  setupOfflineHandling() {
    window.addEventListener('online', () => {
      this.handleOnlineStatus(true);
    });
    
    window.addEventListener('offline', () => {
      this.handleOnlineStatus(false);
    });
    
    // Check initial status
    this.handleOnlineStatus(navigator.onLine);
  }

  /**
   * Setup background sync
   */
  setupBackgroundSync() {
    if ('serviceWorker' in navigator && 'sync' in window.ServiceWorkerRegistration.prototype) {
      // Background sync will be handled by service worker
      console.log('✅ Background sync supported');
    } else {
      console.warn('⚠️ Background sync not supported');
    }
  }

  /**
   * Setup analytics
   */
  setupAnalytics() {
    // Only in production and with user consent
    if (window.APP_CONFIG.isProduction && this.hasAnalyticsConsent()) {
      this.initAnalytics();
    }
  }

  /**
   * Check analytics consent
   */
  hasAnalyticsConsent() {
    return localStorage.getItem('analytics-consent') === 'true';
  }

  /**
   * Initialize analytics
   */
  initAnalytics() {
    // Placeholder for analytics initialization
    console.log('📊 Analytics initialized');
    
    // Track page views
    this.trackPageView();
    
    // Track user interactions
    this.setupInteractionTracking();
  }

  /**
   * Track page view
   */
  trackPageView() {
    // Implementation depends on analytics provider
    console.log('📊 Page view tracked');
  }

  /**
   * Setup interaction tracking
   */
  setupInteractionTracking() {
    // Track button clicks
    document.addEventListener('click', (e) => {
      if (e.target.matches('button, [role="button"]')) {
        const buttonText = e.target.textContent.trim();
        console.log('📊 Button clicked:', buttonText);
      }
    });
  }

  /**
   * Utility functions
   */
  
  formatDate(dateString) {
    if (!dateString) return 'تاریخ نامشخص';
    
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffInHours = Math.floor((now - date) / (1000 * 60 * 60));
      
      if (diffInHours < 1) return 'کمتر از یک ساعت پیش';
      if (diffInHours < 24) return `${diffInHours} ساعت پیش`;
      
      const diffInDays = Math.floor(diffInHours / 24);
      if (diffInDays < 7) return `${diffInDays} روز پیش`;
      
      return new Intl.DateTimeFormat('fa-IR').format(date);
    } catch {
      return 'تاریخ نامشخص';
    }
  }

  escapeHtml(text) {
    const map = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    };
    
    return text.replace(/[&<>"']/g, (m) => map[m]);
  }

  debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func.apply(this, args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }

  throttle(func, limit) {
    let inThrottle;
    return function executedFunction(...args) {
      if (!inThrottle) {
        func.apply(this, args);
        inThrottle = true;
        setTimeout(() => inThrottle = false, limit);
      }
    };
  }

  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  /**
   * Event handlers
   */
  
  handleWindowResize() {
    const wasMobile = window.APP_CONFIG.isMobile;
    window.APP_CONFIG.isMobile = window.innerWidth < 768;
    
    if (wasMobile !== window.APP_CONFIG.isMobile) {
      window.eventBus.emit('viewport.changed', {
        isMobile: window.APP_CONFIG.isMobile,
        width: window.innerWidth,
        height: window.innerHeight
      });
    }
  }

  handleOnlineStatus(isOnline) {
    console.log(isOnline ? '🌐 Back online' : '🚫 Gone offline');
    
    // Show/hide offline indicator
    let offlineIndicator = document.getElementById('offline-indicator');
    
    if (!isOnline && !offlineIndicator) {
      offlineIndicator = document.createElement('div');
      offlineIndicator.id = 'offline-indicator';
      offlineIndicator.className = 'fixed top-0 left-0 right-0 bg-red-600 text-white text-center py-2 z-50';
      offlineIndicator.textContent = '🚫 اتصال اینترنت قطع است';
      document.body.appendChild(offlineIndicator);
    } else if (isOnline && offlineIndicator) {
      offlineIndicator.remove();
    }
    
    window.eventBus.emit('network.status', { isOnline });
  }

  handleGlobalKeydown(e) {
    // Escape key - close modals/drawers
    if (e.key === 'Escape') {
      window.eventBus.emit('escape.pressed');
    }
    
    // Ctrl/Cmd + K - Global search (if implemented)
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
      e.preventDefault();
      window.eventBus.emit('search.focus');
    }
    
    // Alt + 1-9 - Tab switching
    if (e.altKey && e.key >= '1' && e.key <= '9') {
      e.preventDefault();
      const tabIndex = parseInt(e.key) - 1;
      window.eventBus.emit('tab.switch', { index: tabIndex });
    }
  }

  handleVisibilityChange() {
    if (document.hidden) {
      console.log('📱 App went to background');
      window.eventBus.emit('app.background');
    } else {
      console.log('📱 App came to foreground');
      window.eventBus.emit('app.foreground');
    }
  }

  handleBeforeUnload(e) {
    // Check if there are unsaved changes
    const hasUnsavedChanges = window.eventBus.events['unsaved.changes']?.length > 0;
    
    if (hasUnsavedChanges) {
      e.preventDefault();
      e.returnValue = 'تغییرات ذخیره نشده شما از بین خواهد رفت. آیا مطمئن هستید؟';
    }
  }

  handleInitializationError(error) {
    console.error('💥 Critical initialization error:', error);
    
    // Show user-friendly error message
    document.body.innerHTML = `
      <div class="min-h-screen bg-red-50 flex items-center justify-center p-4">
        <div class="bg-white rounded-lg shadow-lg p-8 max-w-md text-center">
          <div class="text-red-600 text-6xl mb-4">💥</div>
          <h1 class="text-2xl font-bold text-gray-900 mb-4">خطا در راه‌اندازی</h1>
          <p class="text-gray-600 mb-6">متأسفانه در راه‌اندازی سامانه خطایی رخ داده است.</p>
          <button onclick="location.reload()" class="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700">
            تلاش مجدد
          </button>
        </div>
      </div>
    `;
  }

  redirectToLogin() {
    window.location.href = 'login.html';
  }

  reportError(error, context) {
    // Log error locally
    console.error(`Error in ${context}:`, error);
    
    // In production, send to error reporting service
    if (window.APP_CONFIG.isProduction) {
      // Implementation depends on error reporting service
      console.log('📊 Error reported to monitoring service');
    }
  }

  showUpdateNotification() {
    const notification = document.createElement('div');
    notification.className = 'fixed bottom-4 right-4 bg-blue-600 text-white p-4 rounded-lg shadow-lg z-50 max-w-sm';
    notification.innerHTML = `
      <div class="flex items-center justify-between">
        <div>
          <h4 class="font-semibold">نسخه جدید در دسترس است</h4>
          <p class="text-sm opacity-90">برای استفاده از آخرین ویژگی‌ها بروزرسانی کنید</p>
        </div>
        <button onclick="location.reload()" class="bg-white text-blue-600 px-3 py-1 rounded text-sm font-semibold hover:bg-gray-100">
          بروزرسانی
        </button>
      </div>
    `;
    
    document.body.appendChild(notification);
    
    // Auto-remove after 10 seconds
    setTimeout(() => {
      if (notification.parentNode) {
        notification.remove();
      }
    }, 10000);
  }
}

/**
 * User Management Module
 */
class UserManager {
  constructor() {
    this.currentUser = null;
    this.token = localStorage.getItem('accessToken');
    this.init();
  }

  async init() {
    if (this.token) {
      await this.loadCurrentUser();
    }
    
    this.setupEventListeners();
    window.userManager = this;
  }

  async loadCurrentUser() {
    try {
      const response = await fetch(`${window.BASE_URL}/users/me`, {
        headers: {
          'Authorization': `Bearer ${this.token}`
        }
      });

      if (response.ok) {
        this.currentUser = await response.json();
        window.eventBus.emit('user.loaded', this.currentUser);
      }
    } catch (error) {
      console.error('Failed to load current user:', error);
    }
  }

  setupEventListeners() {
    window.eventBus.on('user.update', (userData) => {
      this.updateUser(userData);
    });

    window.eventBus.on('user.logout', () => {
      this.logout();
    });
  }

  async updateUser(userData) {
    try {
      const response = await fetch(`${window.BASE_URL}/users/me`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${this.token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(userData)
      });

      if (response.ok) {
        this.currentUser = await response.json();
        window.eventBus.emit('user.updated', this.currentUser);
        return this.currentUser;
      } else {
        throw new Error('Failed to update user');
      }
    } catch (error) {
      console.error('Failed to update user:', error);
      throw error;
    }
  }

  logout() {
    this.currentUser = null;
    this.token = null;
    localStorage.removeItem('accessToken');
    window.location.href = 'login.html';
  }

  getUser() {
    return this.currentUser;
  }

  isAuthenticated() {
    return !!this.token && !!this.currentUser;
  }
}

/**
 * Chat Management Module
 */
class ChatManager {
  constructor() {
    this.activeSessions = new Map();
    this.messageQueue = [];
    this.isConnected = true;
    this.pollingInterval = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectTimeout = 1000;
    this.init();
  }

  async init() {
    this.setupEventListeners();
    this.setupConnectionMonitoring();
    await this.loadActiveSessions();
    this.startPolling();
    window.chatManager = this;
  }

  setupEventListeners() {
    window.eventBus.on('network.status', ({ isOnline }) => {
      this.handleConnectionChange(isOnline);
    });

    window.eventBus.on('app.background', () => {
      this.pausePolling();
    });

    window.eventBus.on('app.foreground', () => {
      this.resumePolling();
    });

    window.eventBus.on('message.send', (messageData) => {
      this.sendMessage(messageData);
    });

    window.eventBus.on('session.create', (sessionData) => {
      this.createSession(sessionData);
    });

    window.eventBus.on('session.delete', (sessionId) => {
      this.deleteSession(sessionId);
    });
  }

  setupConnectionMonitoring() {
    // Periodically check connection status
    setInterval(() => {
      this.checkConnectionHealth();
    }, 30000); // Check every 30 seconds
  }

  async checkConnectionHealth() {
    try {
      const response = await fetch(`${window.BASE_URL}/health`, {
        method: 'HEAD',
        headers: {
          'Authorization': `Bearer ${window.userManager?.token}`
        },
        timeout: 5000
      });

      if (!response.ok) {
        throw new Error('Health check failed');
      }

      if (!this.isConnected) {
        this.handleReconnection();
      }
    } catch (error) {
      console.warn('Connection health check failed:', error);
      this.handleConnectionLoss();
    }
  }

  handleConnectionChange(isOnline) {
    this.isConnected = isOnline;
    
    if (isOnline) {
      this.handleReconnection();
    } else {
      this.handleConnectionLoss();
    }
  }

  handleConnectionLoss() {
    console.warn('🔌 Connection lost');
    this.isConnected = false;
    this.pausePolling();
    
    // Show connection status to user
    window.eventBus.emit('connection.lost');
    
    // Start reconnection attempts
    this.startReconnectionAttempts();
  }

  handleReconnection() {
    console.log('🔌 Connection restored');
    this.isConnected = true;
    this.reconnectAttempts = 0;
    this.resumePolling();
    
    // Process queued messages
    this.processMessageQueue();
    
    // Refresh active sessions
    this.refreshActiveSessions();
    
    window.eventBus.emit('connection.restored');
  }

  startReconnectionAttempts() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('❌ Max reconnection attempts reached');
      window.eventBus.emit('connection.failed');
      return;
    }

    setTimeout(() => {
      this.reconnectAttempts++;
      console.log(`🔄 Reconnection attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts}`);
      
      this.checkConnectionHealth();
      
      if (!this.isConnected) {
        this.reconnectTimeout = Math.min(this.reconnectTimeout * 2, 30000); // Exponential backoff
        this.startReconnectionAttempts();
      }
    }, this.reconnectTimeout);
  }

  async loadActiveSessions() {
    try {
      const response = await fetch(`${window.BASE_URL}/chat/sessions`, {
        headers: {
          'Authorization': `Bearer ${window.userManager?.token}`
        }
      });

      if (response.ok) {
        const sessions = await response.json();
        sessions.forEach(session => {
          this.activeSessions.set(session.id, session);
        });
        
        console.log(`✅ Loaded ${sessions.length} active sessions`);
        window.eventBus.emit('sessions.loaded', sessions);
      }
    } catch (error) {
      console.error('Failed to load active sessions:', error);
    }
  }

  async refreshActiveSessions() {
    await this.loadActiveSessions();
  }

  startPolling() {
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
    }

    this.pollingInterval = setInterval(() => {
      if (this.isConnected && !document.hidden) {
        this.pollForUpdates();
      }
    }, 2000); // Poll every 2 seconds
  }

  pausePolling() {
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
    }
  }

  resumePolling() {
    if (!this.pollingInterval && this.isConnected) {
      this.startPolling();
    }
  }

  async pollForUpdates() {
    try {
      const sessionIds = Array.from(this.activeSessions.keys());
      if (sessionIds.length === 0) return;

      const response = await fetch(`${window.BASE_URL}/chat/poll`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${window.userManager?.token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ sessionIds })
      });

      if (response.ok) {
        const updates = await response.json();
        this.processUpdates(updates);
      }
    } catch (error) {
      console.error('Polling failed:', error);
    }
  }

  processUpdates(updates) {
    updates.forEach(update => {
      switch (update.type) {
        case 'new_message':
          this.handleNewMessage(update.data);
          break;
        case 'message_updated':
          this.handleMessageUpdate(update.data);
          break;
        case 'session_updated':
          this.handleSessionUpdate(update.data);
          break;
        case 'typing_indicator':
          this.handleTypingIndicator(update.data);
          break;
        default:
          console.warn('Unknown update type:', update.type);
      }
    });
  }

  handleNewMessage(messageData) {
    const session = this.activeSessions.get(messageData.sessionId);
    if (session) {
      if (!session.messages) {
        session.messages = [];
      }
      session.messages.push(messageData);
      session.lastActivity = new Date().toISOString();
      
      window.eventBus.emit('message.received', messageData);
      
      // Show notification if app is in background
      if (document.hidden && messageData.sender !== 'user') {
        this.showNotification(messageData);
      }
      
      // Announce to screen reader
      if (window.announceToScreenReader) {
        window.announceToScreenReader(`پیام جدید از ${messageData.senderName || 'AI'}`);
      }
    }
  }

  handleMessageUpdate(messageData) {
    const session = this.activeSessions.get(messageData.sessionId);
    if (session && session.messages) {
      const messageIndex = session.messages.findIndex(m => m.id === messageData.id);
      if (messageIndex !== -1) {
        session.messages[messageIndex] = { ...session.messages[messageIndex], ...messageData };
        window.eventBus.emit('message.updated', messageData);
      }
    }
  }

  handleSessionUpdate(sessionData) {
    const existingSession = this.activeSessions.get(sessionData.id);
    if (existingSession) {
      this.activeSessions.set(sessionData.id, { ...existingSession, ...sessionData });
      window.eventBus.emit('session.updated', sessionData);
    }
  }

  handleTypingIndicator(data) {
    window.eventBus.emit('typing.indicator', data);
  }

  async createSession(sessionData = {}) {
    try {
      const response = await fetch(`${window.BASE_URL}/chat/sessions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${window.userManager?.token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          title: sessionData.title || 'گفتگوی جدید',
          model: sessionData.model || 'gpt-3.5-turbo',
          settings: sessionData.settings || {},
          ...sessionData
        })
      });

      if (response.ok) {
        const newSession = await response.json();
        this.activeSessions.set(newSession.id, newSession);
        
        console.log('✅ New session created:', newSession.id);
        window.eventBus.emit('session.created', newSession);
        
        return newSession;
      } else {
        throw new Error('Failed to create session');
      }
    } catch (error) {
      console.error('Failed to create session:', error);
      throw error;
    }
  }

  async deleteSession(sessionId) {
    try {
      const response = await fetch(`${window.BASE_URL}/chat/sessions/${sessionId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${window.userManager?.token}`
        }
      });

      if (response.ok) {
        this.activeSessions.delete(sessionId);
        
        console.log('✅ Session deleted:', sessionId);
        window.eventBus.emit('session.deleted', sessionId);
        
        return true;
      } else {
        throw new Error('Failed to delete session');
      }
    } catch (error) {
      console.error('Failed to delete session:', error);
      throw error;
    }
  }

  async sendMessage(messageData) {
    const messageId = window.utils.generateId();
    const message = {
      id: messageId,
      sessionId: messageData.sessionId,
      content: messageData.content,
      sender: 'user',
      timestamp: new Date().toISOString(),
      status: 'sending',
      ...messageData
    };

    // Add to local session immediately
    const session = this.activeSessions.get(messageData.sessionId);
    if (session) {
      if (!session.messages) {
        session.messages = [];
      }
      session.messages.push(message);
      session.lastActivity = message.timestamp;
    }

    // Emit event for UI update
    window.eventBus.emit('message.sent', message);

    if (!this.isConnected) {
      // Queue message for later sending
      message.status = 'queued';
      this.messageQueue.push(message);
      window.eventBus.emit('message.queued', message);
      return message;
    }

    try {
      const response = await fetch(`${window.BASE_URL}/chat/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${window.userManager?.token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(message)
      });

      if (response.ok) {
        const sentMessage = await response.json();
        
        // Update local message with server response
        if (session && session.messages) {
          const messageIndex = session.messages.findIndex(m => m.id === messageId);
          if (messageIndex !== -1) {
            session.messages[messageIndex] = sentMessage;
          }
        }

        console.log('✅ Message sent successfully:', messageId);
        window.eventBus.emit('message.delivered', sentMessage);
        
        return sentMessage;
      } else {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Failed to send message:', error);
      
      // Update message status to failed
      message.status = 'failed';
      message.error = error.message;
      
      if (session && session.messages) {
        const messageIndex = session.messages.findIndex(m => m.id === messageId);
        if (messageIndex !== -1) {
          session.messages[messageIndex] = message;
        }
      }

      window.eventBus.emit('message.failed', message);
      throw error;
    }
  }

  async retryMessage(messageId) {
    const session = Array.from(this.activeSessions.values())
      .find(s => s.messages?.some(m => m.id === messageId));
    
    if (!session) {
      throw new Error('Message not found');
    }

    const message = session.messages.find(m => m.id === messageId);
    if (!message) {
      throw new Error('Message not found');
    }

    // Reset message status
    message.status = 'sending';
    delete message.error;
    
    window.eventBus.emit('message.retry', message);
    
    try {
      return await this.sendMessage({
        sessionId: session.id,
        content: message.content,
        id: messageId // Keep the same ID
      });
    } catch (error) {
      message.status = 'failed';
      message.error = error.message;
      window.eventBus.emit('message.failed', message);
      throw error;
    }
  }

  processMessageQueue() {
    if (this.messageQueue.length === 0) return;
    
    console.log(`📤 Processing ${this.messageQueue.length} queued messages`);
    
    const queuedMessages = [...this.messageQueue];
    this.messageQueue = [];
    
    queuedMessages.forEach(async (message) => {
      try {
        message.status = 'sending';
        await this.sendMessage(message);
      } catch (error) {
        console.error('Failed to send queued message:', error);
        // Re-queue failed messages
        this.messageQueue.push(message);
      }
    });
  }

  showNotification(messageData) {
    if ('Notification' in window && Notification.permission === 'granted') {
      const notification = new Notification('پیام جدید', {
        body: messageData.content.substring(0, 100) + (messageData.content.length > 100 ? '...' : ''),
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        tag: `message-${messageData.sessionId}`,
        requireInteraction: false,
        silent: false
      });

      notification.onclick = () => {
        window.focus();
        window.eventBus.emit('session.focus', messageData.sessionId);
        notification.close();
      };

      // Auto-close after 5 seconds
      setTimeout(() => {
        notification.close();
      }, 5000);
    }
  }

  async requestNotificationPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
      const permission = await Notification.requestPermission();
      console.log('Notification permission:', permission);
      return permission === 'granted';
    }
    return Notification.permission === 'granted';
  }

  getSession(sessionId) {
    return this.activeSessions.get(sessionId);
  }

  getAllSessions() {
    return Array.from(this.activeSessions.values());
  }

  async updateSessionTitle(sessionId, title) {
    const session = this.activeSessions.get(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    try {
      const response = await fetch(`${window.BASE_URL}/chat/sessions/${sessionId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${window.userManager?.token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ title })
      });

      if (response.ok) {
        const updatedSession = await response.json();
        this.activeSessions.set(sessionId, updatedSession);
        window.eventBus.emit('session.updated', updatedSession);
        return updatedSession;
      } else {
        throw new Error('Failed to update session title');
      }
    } catch (error) {
      console.error('Failed to update session title:', error);
      throw error;
    }
  }

  async clearSessionMessages(sessionId) {
    const session = this.activeSessions.get(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    try {
      const response = await fetch(`${window.BASE_URL}/chat/sessions/${sessionId}/messages`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${window.userManager?.token}`
        }
      });

      if (response.ok) {
        session.messages = [];
        session.lastActivity = new Date().toISOString();
        window.eventBus.emit('session.cleared', sessionId);
        return true;
      } else {
        throw new Error('Failed to clear session messages');
      }
    } catch (error) {
      console.error('Failed to clear session messages:', error);
      throw error;
    }
  }

  async exportSession(sessionId, format = 'json') {
    const session = this.activeSessions.get(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    try {
      const response = await fetch(`${window.BASE_URL}/chat/sessions/${sessionId}/export?format=${format}`, {
        headers: {
          'Authorization': `Bearer ${window.userManager?.token}`
        }
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        
        // Create download link
        const a = document.createElement('a');
        a.href = url;
        a.download = `chat-${sessionId}-${Date.now()}.${format}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
        URL.revokeObjectURL(url);
        
        console.log('✅ Session exported successfully');
        return true;
      } else {
        throw new Error('Failed to export session');
      }
    } catch (error) {
      console.error('Failed to export session:', error);
      throw error;
    }
  }

  // Statistics and analytics
  getSessionStats(sessionId) {
    const session = this.activeSessions.get(sessionId);
    if (!session || !session.messages) {
      return null;
    }

    const messages = session.messages;
    const userMessages = messages.filter(m => m.sender === 'user');
    const aiMessages = messages.filter(m => m.sender === 'assistant');
    
    const totalWords = messages.reduce((total, msg) => {
      return total + (msg.content ? msg.content.split(' ').length : 0);
    }, 0);

    const sessionDuration = session.lastActivity && session.createdAt
      ? new Date(session.lastActivity) - new Date(session.createdAt)
      : 0;

    return {
      totalMessages: messages.length,
      userMessages: userMessages.length,
      aiMessages: aiMessages.length,
      totalWords,
      averageMessageLength: totalWords / messages.length || 0,
      sessionDuration: Math.floor(sessionDuration / 1000), // in seconds
      createdAt: session.createdAt,
      lastActivity: session.lastActivity
    };
  }

  getAllStats() {
    const sessions = this.getAllSessions();
    const allStats = sessions.map(session => this.getSessionStats(session.id)).filter(Boolean);
    
    if (allStats.length === 0) {
      return {
        totalSessions: 0,
        totalMessages: 0,
        totalWords: 0,
        averageSessionLength: 0,
        totalTimeSpent: 0
      };
    }

    return {
      totalSessions: allStats.length,
      totalMessages: allStats.reduce((sum, stats) => sum + stats.totalMessages, 0),
      totalWords: allStats.reduce((sum, stats) => sum + stats.totalWords, 0),
      averageSessionLength: allStats.reduce((sum, stats) => sum + stats.totalMessages, 0) / allStats.length,
      totalTimeSpent: allStats.reduce((sum, stats) => sum + stats.sessionDuration, 0)
    };
  }
}

/**
 * Toast Notification System
 */
class ToastManager {
  constructor() {
    this.toasts = [];
    this.container = null;
    this.init();
  }

  init() {
    this.createContainer();
    window.showToast = this.show.bind(this);
    window.toastManager = this;
  }

  createContainer() {
    this.container = document.createElement('div');
    this.container.className = 'fixed top-4 right-4 z-50 space-y-2';
    this.container.id = 'toast-container';
    document.body.appendChild(this.container);
  }

  show(message, type = 'info', duration = 4000) {
    const toast = this.createToast(message, type, duration);
    this.toasts.push(toast);
    this.container.appendChild(toast.element);

    // Animate in
    requestAnimationFrame(() => {
      toast.element.classList.add('animate-slide-in');
    });

    // Auto-remove after duration
    toast.timeout = setTimeout(() => {
      this.remove(toast.id);
    }, duration);

    return toast.id;
  }

  createToast(message, type, duration) {
    const id = window.utils.generateId();
    const icons = {
      success: '✅',
      error: '❌',
      warning: '⚠️',
      info: 'ℹ️'
    };

    const colors = {
      success: 'bg-green-500',
      error: 'bg-red-500',
      warning: 'bg-yellow-500',
      info: 'bg-blue-500'
    };

    const element = document.createElement('div');
    element.className = `${colors[type]} text-white px-4 py-3 rounded-lg shadow-lg max-w-sm transform transition-all duration-300 translate-x-full opacity-0`;
    element.innerHTML = `
      <div class="flex items-center justify-between">
        <div class="flex items-center">
          <span class="text-lg ml-2">${icons[type]}</span>
          <span class="text-sm font-medium">${window.utils.escapeHtml(message)}</span>
        </div>
        <button class="text-white hover:text-gray-200 transition-colors mr-2" onclick="window.toastManager.remove('${id}')">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
          </svg>
        </button>
      </div>
    `;

    // Add slide-in animation class
    const style = document.createElement('style');
    if (!document.querySelector('#toast-animations')) {
      style.id = 'toast-animations';
      style.textContent = `
        .animate-slide-in {
          transform: translateX(0) !important;
          opacity: 1 !important;
        }
        .animate-slide-out {
          transform: translateX(100%) !important;
          opacity: 0 !important;
        }
      `;
      document.head.appendChild(style);
    }

    return {
      id,
      element,
      type,
      message,
      duration,
      timeout: null
    };
  }

  remove(toastId) {
    const toastIndex = this.toasts.findIndex(t => t.id === toastId);
    if (toastIndex === -1) return;

    const toast = this.toasts[toastIndex];
    
    // Clear timeout
    if (toast.timeout) {
      clearTimeout(toast.timeout);
    }

    // Animate out
    toast.element.classList.add('animate-slide-out');
    
    // Remove from DOM after animation
    setTimeout(() => {
      if (toast.element.parentNode) {
        toast.element.parentNode.removeChild(toast.element);
      }
      this.toasts.splice(toastIndex, 1);
    }, 300);
  }

  clear() {
    this.toasts.forEach(toast => {
      if (toast.timeout) {
        clearTimeout(toast.timeout);
      }
      if (toast.element.parentNode) {
        toast.element.parentNode.removeChild(toast.element);
      }
    });
    this.toasts = [];
  }
}

/**
 * Initialize Application
 */
document.addEventListener('DOMContentLoaded', () => {
  console.log('🚀 Starting AI Chat Application...');
  
  // Initialize core modules
  new ToastManager();
  new AppManager();
  new UserManager();
  new ChatManager();
  
  console.log('✅ Application modules initialized');
});