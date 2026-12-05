import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { TopBar } from "@/components/ui/TopBar";

afterEach(() => {
  cleanup();
});

function classListOf(el: Element): string[] {
  return (el.getAttribute("class") ?? "").trim().split(/\s+/).filter(Boolean);
}

describe("TopBar", () => {
  it("mobilde flex-wrap, sm ustunde sm:flex-nowrap ve ust katman icin relative z-10 kullanir", () => {
    render(
      <TopBar>
        <button type="button">Odak modu</button>
        <span>15:00</span>
      </TopBar>,
    );

    const header = screen.getByRole("banner");
    const classes = classListOf(header);

    expect(classes).toContain("flex-wrap");
    expect(classes).toContain("sm:flex-nowrap");
    expect(classes).toContain("relative");
    expect(classes).toContain("z-10");
    // Negatif: bare flex-nowrap olmamali ki mobilde tasma olmasin
    expect(classes).not.toContain("flex-nowrap");
  });

  it("sag grubu mobilde saga yasli sarilabilir, sm ustunde tek satir tutar", () => {
    render(
      <TopBar>
        <button type="button">Odak modu</button>
        <span>15:00</span>
      </TopBar>,
    );

    const button = screen.getByRole("button", { name: "Odak modu" });
    const rightGroup = button.parentElement;
    expect(rightGroup).not.toBeNull();

    const classes = classListOf(rightGroup!);
    expect(classes).toContain("ml-auto");
    expect(classes).toContain("flex-wrap");
    expect(classes).toContain("justify-end");
    expect(classes).toContain("sm:flex-nowrap");
    expect(classes).not.toContain("flex-nowrap");
  });

  it("negatif: children verilmediginde sag grup kapsayicisi render edilmez", () => {
    render(<TopBar />);

    const header = screen.getByRole("banner");
    expect(header.querySelector("div")).toBeNull();
  });

  it("negatif: logo ve marka yazisi boyut siniflari kucultulmez veya gizlenmez", () => {
    render(
      <TopBar>
        <button type="button">Odak modu</button>
      </TopBar>,
    );

    const logoImg = screen.getByAltText("AdımAdım logosu");
    const logoClasses = classListOf(logoImg);
    expect(logoClasses).toEqual(
      expect.arrayContaining([
        "h-[38px]",
        "w-[48px]",
        "sm:h-[50px]",
        "sm:w-[64px]",
      ]),
    );
    expect(logoClasses).not.toContain("hidden");

    const brandText = screen.getByText("AdımAdım");
    const brandClasses = classListOf(brandText);
    expect(brandClasses).toEqual(
      expect.arrayContaining(["text-[28px]", "sm:text-[40px]"]),
    );
    expect(brandClasses).not.toContain("hidden");
    expect(brandClasses).not.toContain("sr-only");
  });

  it("regresyon: kompakt ve varsayilan dolgu siniflari korunur", () => {
    const { rerender } = render(<TopBar />);
    let header = screen.getByRole("banner");
    expect(header.getAttribute("data-kompakt")).toBe("false");
    expect(classListOf(header)).toEqual(
      expect.arrayContaining([
        "py-2",
        "sm:py-4",
        "[@media(max-height:800px)]:py-2",
      ]),
    );

    rerender(<TopBar kompakt />);
    header = screen.getByRole("banner");
    expect(header.getAttribute("data-kompakt")).toBe("true");
    const kompaktClasses = classListOf(header);
    expect(kompaktClasses).toEqual(
      expect.arrayContaining(["py-1.5", "sm:py-2"]),
    );
    expect(kompaktClasses).not.toContain("sm:py-4");
  });
});
