import { describe, expect, it } from "vitest";
import { ACCESS_HEADER, isAuthorized } from "./access";

const request = (code?: string) =>
  new Request("http://localhost/api/turn", { headers: code ? { [ACCESS_HEADER]: code } : {} });

describe("isAuthorized", () => {
  it("allows every request when no code is configured", () => {
    expect(isAuthorized(request(), "")).toBe(true);
  });

  it("requires the configured code", () => {
    expect(isAuthorized(request("secret"), "secret")).toBe(true);
    expect(isAuthorized(request("wrong!"), "secret")).toBe(false);
    expect(isAuthorized(request(), "secret")).toBe(false);
  });
});
