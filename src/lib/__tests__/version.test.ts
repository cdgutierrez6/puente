import { describe, expect, it } from "vitest";
import { versionDesplegada } from "../version";

describe("versionDesplegada", () => {
  it("abrevia el commit a 7 caracteres", () => {
    expect(versionDesplegada("7bee4fa0123456789abcdef0123456789abcdef0")).toBe("7bee4fa");
  });

  it("sin commit o con un valor que no lo es, no muestra nada", () => {
    expect(versionDesplegada("")).toBeNull();
    expect(versionDesplegada("<script>")).toBeNull();
  });
});
