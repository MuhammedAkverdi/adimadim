import { describe, expect, it } from "vitest";
import { basamakliSeviye, erimeDurumu } from "@/components/ui/dondurma";

describe("erimeDurumu", () => {
  it("oran = 1 için tam top ve 0 damla döner", () => {
    const d = erimeDurumu(1);
    expect(d.asama).toBe("tam");
    expect(d.olcekY).toBe(1);
    expect(d.olcekX).toBe(1);
    expect(d.damlaSayisi).toBe(0);
    expect(d.birikinti).toBe(false);
    expect(d.seviye).toBe(100);
  });

  it("oran = 0.5 için ölçek ~0.5–0.6 aralığında ve damla 1–3 arası olur", () => {
    const d = erimeDurumu(0.5);
    expect(d.asama).toBe("eriyor");
    expect(d.olcekY).toBeGreaterThanOrEqual(0.5);
    expect(d.olcekY).toBeLessThanOrEqual(0.6);
    expect(d.damlaSayisi).toBeGreaterThanOrEqual(1);
    expect(d.damlaSayisi).toBeLessThanOrEqual(3);
    expect(d.birikinti).toBe(false);
  });

  it("oran = 0.1 için son %20 birikinti aşamasına geçer", () => {
    const d = erimeDurumu(0.1);
    expect(d.asama).toBe("birikinti");
    expect(d.birikinti).toBe(true);
    expect(d.olcekY).toBeLessThan(0.25);
  });

  it("oran = 0 için tamamen erimiş birikinti ve 0 damla döner", () => {
    const d = erimeDurumu(0);
    expect(d.asama).toBe("birikinti");
    expect(d.birikinti).toBe(true);
    expect(d.olcekY).toBe(0);
    expect(d.damlaSayisi).toBe(0);
    expect(d.seviye).toBe(0);
  });

  it("sabit modda 4 basamak (100/75/50/25) kullanır ve damla 0 olur (0.62 -> 0.5)", () => {
    const altmisIki = erimeDurumu(0.62, { sabit: true });
    expect(altmisIki.seviye).toBe(50);
    expect(altmisIki.oran).toBe(0.5);
    expect(altmisIki.olcekY).toBe(0.5);
    expect(altmisIki.damlaSayisi).toBe(0);

    expect(erimeDurumu(1, { sabit: true }).seviye).toBe(100);
    expect(erimeDurumu(0.75, { sabit: true }).seviye).toBe(75);
    expect(erimeDurumu(0.25, { sabit: true }).seviye).toBe(25);
    expect(erimeDurumu(0.1, { sabit: true }).seviye).toBe(25);
    expect(erimeDurumu(0.1, { sabit: true }).damlaSayisi).toBe(0);
  });

  it("negatif, >1 ve NaN girdilerde güvenli sınıra çeker", () => {
    const negatif = erimeDurumu(-0.4);
    expect(negatif.oran).toBe(0);
    expect(negatif.birikinti).toBe(true);
    expect(negatif.damlaSayisi).toBe(0);

    const nanDeger = erimeDurumu(Number.NaN);
    expect(nanDeger.oran).toBe(0);
    expect(nanDeger.birikinti).toBe(true);

    const asiri = erimeDurumu(1.8);
    expect(asiri.oran).toBe(1);
    expect(asiri.asama).toBe("tam");
    expect(asiri.damlaSayisi).toBe(0);

    expect(basamakliSeviye(-1)).toBe(0);
    expect(basamakliSeviye(Number.POSITIVE_INFINITY)).toBe(0);
    expect(basamakliSeviye(0.62)).toBe(50);
  });
});
