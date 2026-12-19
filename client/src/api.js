import { authApi } from "./services/api";

export { default } from "./services/api";

export function sessionUrl(path) {
  return new URL(authApi.getUri({ url: "/" + path }), window.location.origin).href;
}

export function prepareSession() {
  return authApi.get("/sanctum/csrf-cookie");
}
