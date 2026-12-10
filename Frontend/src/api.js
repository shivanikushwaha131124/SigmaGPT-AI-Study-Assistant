export const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8080";

export const getAuthHeaders = (isFormData = false) => {
    const token = localStorage.getItem("sigmagpt_token");
    const headers = {};
    if (!isFormData) {
        headers["Content-Type"] = "application/json";
    }
    if (token) {
        headers["Authorization"] = `Bearer ${token}`;
    }
    return headers;
};
