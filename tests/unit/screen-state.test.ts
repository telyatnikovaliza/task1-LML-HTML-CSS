import { describe, expect, it } from "vitest";
import { readScreenState } from "@/lib/screen-state";

describe("состояние экрана из адреса (?state=…)", () => {
  it("знает загрузку, пустоту и ошибку", () => {
    expect(readScreenState("loading")).toBe("loading");
    expect(readScreenState("empty")).toBe("empty");
    expect(readScreenState("error")).toBe("error");
  });

  it("без параметра или с чужим значением — обычный экран (успех)", () => {
    expect(readScreenState(undefined)).toBeNull();
    expect(readScreenState("success")).toBeNull();
    expect(readScreenState("<script>")).toBeNull();
  });

  it("если параметр повторён — берётся первый", () => {
    expect(readScreenState(["error", "empty"])).toBe("error");
  });
});
