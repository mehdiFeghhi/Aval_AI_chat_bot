/**
 * Chat Management Module
 * مدیریت چت و گفتگو با هوش مصنوعی
 */
var historySessions = [];
var currentSessionidMain = 0;
class ChatManager {
  constructor() {
    this.messages = [];
    this.isTyping = false;
    this.currentSessionId = null;
    this.baseURL = window.BASE_URL || BASE_URL;
    this.token = localStorage.getItem("accessToken");
    this.init();
  }

  /**
   * Initialize chat manager
   */
  init() {
    this.setupEventListeners();
    this.setupSessionDrawer();
    this.setupMobileMenu();
    this.loadInitialState();
  }

  /**
   * Setup event listeners
   */
  setupEventListeners() {
    // Chat form submission
    const chatForm = document.getElementById("chatForm");
    if (chatForm) {
      chatForm.addEventListener("submit", (e) => this.handleMessageSubmit(e));
    }

    // Message input handlers
    const chatMessage = document.getElementById("chatMessage");
    if (chatMessage) {
      // Auto-resize textarea
      chatMessage.addEventListener("input", () => this.autoResizeTextarea(chatMessage));
      
      // Enter to send (Shift+Enter for new line)
      chatMessage.addEventListener("keydown", (e) => this.handleKeyDown(e));
    }

    // Session form
    const createSessionForm = document.getElementById("createSessionForm");
    if (createSessionForm) {
      createSessionForm.addEventListener("submit", (e) => this.handleSessionCreate(e));
    }
  }

  /**
   * Setup session drawer
   */
  setupSessionDrawer() {
    const openDrawerBtn = document.getElementById("openDrawerBtn");
    const closeDrawerBtn = document.getElementById("closeDrawerBtn");
    const drawer = document.getElementById("sessionsDrawer");
    const overlay = document.getElementById("drawerOverlay");

    if (openDrawerBtn) {
      openDrawerBtn.addEventListener("click", () => this.openSessionDrawer());
    }

    if (closeDrawerBtn) {
      closeDrawerBtn.addEventListener("click", () => this.closeSessionDrawer());
    }

    if (overlay) {
      overlay.addEventListener("click", () => this.closeSessionDrawer());
    }
  }

  /**
   * Setup mobile menu
   */
  setupMobileMenu() {
    const mobileMenuBtn = document.getElementById("mobileMenuBtn");
    const sidebar = document.querySelector(".desktop-sidebar");
    const mobileOverlay = document.getElementById("mobileOverlay");

    if (mobileMenuBtn && sidebar && mobileOverlay) {
      mobileMenuBtn.addEventListener("click", () => {
        sidebar.classList.toggle("mobile-open");
        mobileOverlay.classList.toggle("hidden");
      });

      mobileOverlay.addEventListener("click", () => {
        sidebar.classList.remove("mobile-open");
        mobileOverlay.classList.add("hidden");
      });
    }
  }

  /**
   * Load initial state
   */
  loadInitialState(sessionId = null) {
    // Load any saved session ID
    if (sessionId) {
        //sessionIdInput.value = savedSessionId;
        this.currentSessionId = sessionId;
        currentSessionidMain = sessionId;
      }else {
        currentSessionidMain = 0;
      
    }

    // Initialize empty chat
    this.initializeEmptyChat();
  }

  /**
   * Initialize empty chat display
   */
  initializeEmptyChat() {
    
    const chatBox = document.getElementById("chatBox");
    if (!chatBox) return;

    chatBox.innerHTML = `
      <div class="flex items-center justify-center h-full text-gray-500">
        <div class="text-center animate-pulse-soft">
          <svg class="w-16 h-16 mx-auto mb-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path>
          </svg>
          <p class="text-lg font-medium">گفتگو را شروع کنید</p>
          <p class="text-sm text-gray-400 mt-2">پیام‌های شما اینجا نمایش داده خواهند شد</p>
        </div>
      </div>
    `;
  }

  /**
   * Handle message submission
   */
  async handleMessageSubmit(event) {
    event.preventDefault();

    const messageInput = document.getElementById("chatMessage");
    const titleInput = document.getElementById("chatSessionId");
    const modelSelect = document.getElementById("chatModel");

    if (!messageInput || !titleInput || !modelSelect) {
      this.showToast("خطا در یافتن عناصر فرم", "error");
      return;
    }

    const message = messageInput.value.trim();
    const title = titleInput.value.trim();
    const model = modelSelect.value;

    // Validation
    if (!message) {
      this.showToast("لطفاً پیام خود را وارد کنید", "error");
      messageInput.focus();
      return;
    }
    let sessionId = "";
      if(currentSessionidMain && currentSessionidMain !== 0){
          sessionId = currentSessionidMain;
      }else{
        var sess = await window.sessionManager.createSession(title,model);
        sessionId = sess._id;
        currentSessionidMain = sessionId;
      }
    if (!sessionId) {
      this.showToast("لطفاً شناسه جلسه را وارد کنید", "error");
      sessionIdInput.focus();
      return;
    }

    // Prevent multiple submissions
    if (this.isTyping) {
      this.showToast("لطفاً صبر کنید تا پاسخ قبلی دریافت شود", "info");
      return;
    }

    // Save current session
    this.currentSessionId = sessionId;
    localStorage.setItem("currentSessionId", sessionId);

    // Clear input and add user message
    messageInput.value = "";
    this.autoResizeTextarea(messageInput);
    this.addMessage(message, "user");

    // Show typing indicator
    const typingId = this.addTypingIndicator();
    this.isTyping = true;

    try {
      // Send message to API
      const response = await this.sendMessage(sessionId, message, model);
      
      // Remove typing indicator
      this.removeTypingIndicator(typingId);
      this.isTyping = false;

      // Add AI response
      if (response.success && response.data) {
        const aiMessage = response.data.response || response.data.message || "پاسخی دریافت نشد";
        this.addMessage(aiMessage, "ai");
      } else {
        throw new Error(response.message || "خطا در دریافت پاسخ");
      }

    } catch (error) {
      // Remove typing indicator
      this.removeTypingIndicator(typingId);
      this.isTyping = false;

      // Show error message
      console.error("Chat error:", error);
      this.addMessage(`❌ خطا در دریافت پاسخ: ${error.message}`, "error");
      this.showToast("خطا در ارسال پیام", "error");
    }
  }

  /**
   * Send message to API
   */
  async sendMessage(sessionId, message, model) {
    const url = `${this.baseURL}/chat/completions`;
    
    const payload = {
      session_id: sessionId,
      message: message,
      model: model,
      temperature: 0.7,
      max_tokens: 500
    };

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${this.token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || response.statusText);
      }

      const data = await response.json();
      return { success: true, data };
    } catch (error) {
      return { success: false, message: error.message };
    }
  }

  /**
   * Add message to chat
   */
  addMessage(content, type = "user") {
    const chatBox = document.getElementById("chatBox");
    if (!chatBox) return;

    // Clear empty state if exists
    const emptyState = chatBox.querySelector('.flex.items-center.justify-center');
    if (emptyState) {
      chatBox.innerHTML = '';
    }

    // Create message element
    const messageElement = this.createMessageElement(content, type);
    chatBox.appendChild(messageElement);

    // Scroll to bottom
    this.scrollToBottom();

    // Add to messages array
    this.messages.push({
      content,
      type,
      timestamp: new Date()
    });
  }

  /**
   * Create message element
   */
  createMessageElement(content, type) {
    const messageDiv = document.createElement("div");
    messageDiv.className = `flex ${type === "user" ? "justify-start" : "justify-end"} animate-slide-up mb-4`;

    const bubbleClass = this.getBubbleClass(type);
    const icon = this.getMessageIcon(type);
    const timestamp = new Date().toLocaleTimeString('fa-IR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
    debugger;
//  <p class="text-sm font-medium leading-relaxed whitespace-pre-wrap">${this.escapeHtml(content)}</p>
    messageDiv.innerHTML = `
      <div class="${bubbleClass} px-4 py-3 max-w-xs md:max-w-md lg:max-w-lg shadow-lg">
        <div class="flex items-start gap-3">
          ${icon}
          <div class="flex-1 min-w-0">
           ${processAIResponse(content)}
            <span class="text-xs opacity-70 mt-2 block">${timestamp}</span>
          </div>
        </div>
      </div>
    `;

    return messageDiv;
  }

  /**
   * Get bubble CSS class based on message type
   */
  getBubbleClass(type) {
    switch (type) {
      case "user":
        return "chat-bubble-user text-white";
      case "error":
        return "bg-red-100 text-red-800 border border-red-200 rounded-2xl";
      case "ai":
      default:
        return "chat-bubble-ai text-gray-800";
    }
  }

  /**
   * Get message icon based on type
   */
  getMessageIcon(type) {
    switch (type) {
      case "user":
        return `
          <svg class="w-5 h-5 mt-1 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
          </svg>
        `;
      case "error":
        return `
          <svg class="w-5 h-5 mt-1 flex-shrink-0 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>
        `;
      case "ai":
      default:
        return `
          <svg class="w-5 h-5 mt-1 flex-shrink-0 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
          </svg>
        `;
    }
  }

  /**
   * Add typing indicator
   */
  addTypingIndicator() {
    const chatBox = document.getElementById("chatBox");
    if (!chatBox) return null;

    const typingId = `typing-${Date.now()}`;
    const typingDiv = document.createElement("div");
    typingDiv.id = typingId;
    typingDiv.className = "flex justify-end animate-slide-up mb-4";

    typingDiv.innerHTML = `
      <div class="chat-bubble-ai text-gray-800 px-4 py-3 max-w-xs shadow-lg">
        <div class="flex items-center gap-3">
          <svg class="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
          </svg>
          <div class="typing-indicator">
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
          </div>
          <span class="text-sm text-gray-500">در حال تایپ...</span>
        </div>
      </div>
    `;

    chatBox.appendChild(typingDiv);
    this.scrollToBottom();

    return typingId;
  }

  /**
   * Remove typing indicator
   */
  removeTypingIndicator(typingId) {
    if (!typingId) return;
    
    const typingElement = document.getElementById(typingId);
    if (typingElement) {
      typingElement.remove();
    }
  }

  /**
   * Handle session creation
   */
  async handleSessionCreate(event) {
    event.preventDefault();

    const titleInput = document.getElementById("sessionTitle");
    const modelSelect = document.getElementById("sessionModel");

    if (!titleInput || !modelSelect) return;

    const title = titleInput.value.trim();
    const model = modelSelect.value;

    if (!title) {
      this.showToast("لطفاً عنوان جلسه را وارد کنید", "error");
      titleInput.focus();
      return;
    }

    try {
      const newSession = await window.sessionManager.createSession(title, model);
      
      // Clear form
      titleInput.value = "";
      
      // Set as current session
      const sessionIdInput = document.getElementById("chatSessionId");
      if (sessionIdInput) {
        sessionIdInput.value = newSession.id || newSession.session_id || "";
        this.currentSessionId = newSession.id || newSession.session_id;
        localStorage.setItem("currentSessionId", this.currentSessionId);
      }

      // Show success message
      this.showToast("جلسه با موفقیت ایجاد شد", "success");

      // Switch to chat tab
      const chatTab = document.querySelector('[data-target="chat"]');
      if (chatTab) {
        chatTab.click();
      }

    } catch (error) {
      console.error("Session creation error:", error);
      this.showToast(`خطا در ایجاد جلسه: ${error.message}`, "error");
    }
  }

  /**
   * Open session drawer
   */
  async openSessionDrawer() {
    const drawer = document.getElementById("sessionsDrawer");
    const overlay = document.getElementById("drawerOverlay");

    if (!drawer || !overlay) return;

    // Show drawer
    drawer.classList.add("open");
    overlay.classList.remove("hidden");

    // Load sessions
    await this.loadRecentSessions();
  }

  /**
   * Close session drawer
   */
  closeSessionDrawer() {
    const drawer = document.getElementById("sessionsDrawer");
    const overlay = document.getElementById("drawerOverlay");

    if (drawer) drawer.classList.remove("open");
    if (overlay) overlay.classList.add("hidden");
  }

  /**
   * Load recent sessions
   */
  async loadRecentSessions() {
    const sessionList = document.getElementById("sessionList");
    if (!sessionList) return;

    // Show loading
    sessionList.innerHTML = `
      <div class="text-center py-8 text-gray-500">
        <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p>در حال بارگذاری...</p>
      </div>
    `;

    try {
      const sessions = await window.sessionManager.getSessions(20);

      if (sessions.length === 0) {
        sessionList.innerHTML = `
          <div class="text-center py-8 text-gray-500">
            <svg class="w-12 h-12 mx-auto mb-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"/>
            </svg>
            <p>هیچ جلسه‌ای یافت نشد</p>
            <p class="text-sm mt-2">اولین جلسه خود را ایجاد کنید</p>
          </div>
        `;
        return;
      }

      // Render sessions
      sessionList.innerHTML = sessions.map(session => this.createSessionItem(session)).join('');

      // Add click handlers
      this.attachSessionClickHandlers();

    } catch (error) {
      console.error("Error loading sessions:", error);
      sessionList.innerHTML = `
        <div class="text-center py-8 text-red-500">
          <svg class="w-12 h-12 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>
          <p>خطا در بارگذاری جلسات</p>
          <button onclick="window.chatManager.loadRecentSessions()" class="mt-2 text-blue-600 hover:text-blue-800">تلاش مجدد</button>
        </div>
      `;
    }
  }

  /**
   * Create session item HTML
   */
  createSessionItem(session) {
    const sessionId = session.id || session.session_id;
    const title = this.escapeHtml(session.title || 'جلسه بدون عنوان');
    const model = session.model || 'مدل نامشخص';
    const date = this.formatDate(session.created_at || session.date);
    const lastMessage = session.last_message ? this.escapeHtml(session.last_message.substring(0, 50) + '...') : '';
    const isActive = session.active || false;

    return `
      <li class="session-item glass-effect p-4 rounded-xl border border-white/10 hover:border-white/20 transition-all cursor-pointer hover:transform hover:scale-105" data-session-id="${sessionId}">
        <div class="flex items-center justify-between">
          <div class="flex-1 min-w-0">
            <h4 class="font-semibold text-gray-800 truncate">${title}</h4>
            <p class="text-sm text-gray-600">${model} • ${date}</p>
            ${lastMessage ? `<p class="text-xs text-gray-500 mt-1 truncate">${lastMessage}</p>` : ''}
          </div>
          <div class="w-3 h-3 ${isActive ? 'bg-green-500 animate-pulse-soft' : 'bg-gray-300'} rounded-full"></div>
        </div>
      </li>
    `;
  }

  /**
   * Attach click handlers to session items
   */
  attachSessionClickHandlers() {
    const sessionItems = document.querySelectorAll('.session-item');
    
    sessionItems.forEach(item => {
      item.addEventListener('click', () => {
        const sessionId = item.dataset.sessionId;
        this.selectSession(sessionId);
      });
    });
  }

  /**
   * Select a session
   */
  selectSession(sessionId) {
    
    // Set session ID in input
    const sessionIdInput = document.getElementById('chatSessionId');
    if (sessionIdInput) {
      sessionIdInput.value = sessionId;
      this.currentSessionId = sessionId;
      localStorage.setItem("currentSessionId", sessionId);
    }

    // Close drawer
    this.closeSessionDrawer();

    // Switch to chat tab
    const chatTab = document.querySelector('[data-target="chat"]');
    if (chatTab) {
      chatTab.click();
    }

    // Show success message
    this.showToast('جلسه انتخاب شد', 'success');

    // Clear current chat (could load session history here)
    this.clearChat();
  }

  /**
   * Clear chat messages
   */
  clearChat() {
    this.messages = [];
    this.initializeEmptyChat();
  }

  /**
   * Auto-resize textarea
   */
  autoResizeTextarea(textarea) {
    textarea.style.height = 'auto';
    textarea.style.height = Math.min(textarea.scrollHeight, 120) + 'px';
  }

  /**
   * Handle keydown events
   */
  handleKeyDown(event) {
    // Enter to send (Shift+Enter for new line)
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      const form = event.target.closest('form');
      if (form) {
        form.dispatchEvent(new Event('submit'));
      }
    }
  }

  /**
   * Scroll chat to bottom
   */
  scrollToBottom() {
    const chatBox = document.getElementById("chatBox");
    if (chatBox) {
      chatBox.scrollTop = chatBox.scrollHeight;
    }
  }

  /**
   * Format date for display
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
      
      return date.toLocaleDateString('fa-IR');
    } catch {
      return 'تاریخ نامشخص';
    }
  }

  /**
   * Escape HTML to prevent XSS
   */
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /**
   * Show toast notification
   */
  showToast(message, type = "success") {
    if (window.showToast) {
      window.showToast(message, type);
    }
  }

  /**
   * Get chat history
   */
  getChatHistory() {
    return this.messages;
  }

  /**
   * Export chat
   */
  exportChat() {
    const history = this.getChatHistory();
    const exportData = {
      sessionId: this.currentSessionId,
      messages: history,
      exportedAt: new Date().toISOString()
    };
    
    const dataStr = JSON.stringify(exportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(dataBlob);
    link.download = `chat-${this.currentSessionId || 'unknown'}-${Date.now()}.json`;
    link.click();
    
    this.showToast('چت با موفقیت صادر شد', 'success');
  }
}

// Initialize when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  // Initialize chat manager
  window.chatManager = new ChatManager();
});

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ChatManager };
}