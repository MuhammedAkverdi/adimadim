import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MatematikAkisi } from "@/components/child/MatematikAkisi";
import {
  ODEV_FOTO_STORAGE_KEY,
  OdevSayfasi,
} from "@/components/child/OdevSayfasi";
import type { Odev } from "@/lib/types";
import matematikFixture from "../fixtures/matematik-bolme.json";

const ORNEK_FOTO =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

const GERCEK_ODEV: Odev = {
  surum: 1,
  ders: "matematik",
  sinif: 3,
  baslik: "3. Sınıf Çarpma Alıştırması",
  sorular: [
    {
      id: "gercek-1",
      no: 1,
      tur: "islem",
      govde: "6 × 4 = ?",
      kontrol: "otomatik",
      cevap_turu: "sayi",
      dogru_cevap: "24",
      mikro_adimlar: [
        {
          yonerge: "Altışar altışar dört kez say.",
          sokratik_ipuclari: ["4 tane 6'yı toplarsak nasıl hesaplarız?"],
        },
      ],
    },
  ],
};

describe("OdevSayfasi ve demo modu", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState({}, "", "/cocuk/matematik");
  });

  afterEach(() => {
    cleanup();
    window.localStorage.clear();
    window.history.replaceState({}, "", "/");
  });

  it("gerçek ödevde fotoğraf varsa 'Ödev sayfana bak' düğmesini gösterir", () => {
    window.localStorage.setItem(ODEV_FOTO_STORAGE_KEY, ORNEK_FOTO);

    render(<MatematikAkisi odev={GERCEK_ODEV} />);

    expect(
      screen.getByRole("button", { name: "Ödev sayfana bak" }),
    ).toBeTruthy();
  });

  it("demo URL'inde (?demo=1) eski fotoğraf olsa bile 'Ödev sayfana bak' görünmez", () => {
    window.localStorage.setItem(ODEV_FOTO_STORAGE_KEY, ORNEK_FOTO);
    window.history.replaceState({}, "", "/cocuk/matematik?demo=1");

    render(<OdevSayfasi />);

    expect(
      screen.queryByRole("button", { name: "Ödev sayfana bak" }),
    ).toBeNull();
  });

  it("fixture kaynaklı demo ödevinde eski fotoğraf olsa bile 'Ödev sayfana bak' görünmez", () => {
    window.localStorage.setItem(ODEV_FOTO_STORAGE_KEY, ORNEK_FOTO);

    render(<MatematikAkisi odev={matematikFixture as Odev} />);

    expect(
      screen.queryByRole("button", { name: "Ödev sayfana bak" }),
    ).toBeNull();
  });
});
