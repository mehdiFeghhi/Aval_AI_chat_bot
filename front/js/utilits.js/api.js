// utils/api.js
export class ApiManager {
  constructor() {
    this.token = localStorage.getItem("accessToken");
    this.baseURL = window.BASE_URL || "http://localhost:8000/api/v1";
  }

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
    const response = await fetch(url, finalOptions);
    if (!response.ok) throw new Error(await response.text() || response.statusText);
    return await response.json();
  }
}
