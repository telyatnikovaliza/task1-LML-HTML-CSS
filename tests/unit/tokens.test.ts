import { describe, expect, it } from "vitest";
import { relativeDayLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

describe("cn и токены кегля", () => {
  it("не выкидывает кегль, когда рядом цвет текста", () => {
    const result = cn("text-trim text-caption", "text-secondary");
    expect(result).toContain("text-caption");
    expect(result).toContain("text-trim");
    expect(result).toContain("text-secondary");
  });

  it("заменяет один кегль другим", () => {
    expect(cn("text-body", "text-micro")).toBe("text-micro");
  });
});

describe("relativeDayLabel", () => {
  it("вчера, сегодня, завтра и пусто для остальных дней", () => {
    expect(relativeDayLabel("2026-12-03", "2026-12-04")).toBe("вчера");
    expect(relativeDayLabel("2026-12-04", "2026-12-04")).toBe("сегодня");
    expect(relativeDayLabel("2026-12-05", "2026-12-04")).toBe("завтра");
    expect(relativeDayLabel("2026-12-06", "2026-12-04")).toBeUndefined();
  });
});
