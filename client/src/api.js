import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? "http://localhost:8000/api" : "/api"),
    timeout: 15000,
    withCredentials: true,
    withXSRFToken: true,
    headers: {
        "Content-Type": "application/json",
    },
});

export function sessionUrl(path) {
    const apiRoot = new URL(api.defaults.baseURL.replace(/\/?$/, "/"), window.location.origin);
    return new URL("../" + path, apiRoot).href;
}

export function prepareSession() {
    return api.get(sessionUrl("sanctum/csrf-cookie"));
}
export default api;
