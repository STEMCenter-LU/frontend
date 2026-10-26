import { beforeEach, expect, test, vi } from "vitest";
import { User } from "@/model/user";
import { apiRequest } from "@/model/api";

vi.mock("@/model/api", () => ({ apiRequest: vi.fn().mockResolvedValue({}) }));

beforeEach(() => vi.mocked(apiRequest).mockClear());

test.each([
  ["register", [{ email: "a@lakeheadu.ca" }, "1.2.3.4"], "/api/v1/account/auth/register", { method: "POST", body: { email: "a@lakeheadu.ca" }, forwardedFor: "1.2.3.4" }],
  ["verifyEmail", ["tok", "1.2.3.4"], "/api/v1/account/auth/verify-email", { method: "POST", body: { token: "tok" }, forwardedFor: "1.2.3.4" }],
  ["resendVerification", ["a@lakeheadu.ca"], "/api/v1/account/auth/resend-verification", { method: "POST", body: { email: "a@lakeheadu.ca" } }],
  ["login", ["a@lakeheadu.ca", "pw", "1.2.3.4"], "/api/v1/account/auth/login", { method: "POST", body: { email: "a@lakeheadu.ca", password: "pw" }, forwardedFor: "1.2.3.4" }],
  ["devLogin", ["admin"], "/api/v1/account/auth/dev-login", { method: "POST", body: { role: "admin" } }],
  ["logout", ["jwt"], "/api/v1/account/auth/logout", { method: "POST", token: "jwt" }],
  ["forgotPassword", ["a@lakeheadu.ca"], "/api/v1/account/auth/forgot-password", { method: "POST", body: { email: "a@lakeheadu.ca" } }],
  ["resetPassword", ["tok", "pw"], "/api/v1/account/auth/reset-password", { method: "POST", body: { token: "tok", password: "pw" } }],
  ["me", ["jwt"], "/api/v1/account", { token: "jwt" }],
])("User.%s calls the matching backend endpoint", async (method, args, path, options) => {
  await User[method](...args);
  expect(apiRequest).toHaveBeenCalledWith(path, expect.objectContaining(options));
});
