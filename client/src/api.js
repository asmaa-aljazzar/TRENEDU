import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL,
    timeout: 15000,
    withCredentials: true,
    withXSRFToken: true,
    headers: {
        "Content-Type": "application/json",
    },
});

export default api;

export function sessionRequest(path, data) {
    const apiBase = api.defaults.baseURL?.replace(/\/$/, "") || "/api";
    const baseURL = new URL("../", new URL(`${apiBase}/`, window.location.origin)).href;
    return api({
        url: path,
        baseURL,
        method: path === "sanctum/csrf-cookie" ? "get" : "post",
        headers: { Accept: "application/json" },
        data,
    });
}
