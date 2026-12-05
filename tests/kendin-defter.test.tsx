import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MatematikAkisi } from "@/components/child";
import { SoruKarti } from "@/components/reading/SoruKarti";
import * as sesIstemci from "@/lib/ses/istemci";
import { aktifOturum, oturumBaslat } from "@/lib/session/oturum";
import type { Odev, OturumOlayi, Soru } from "@/lib/types";

vi.mock("motion/react", async () => {
  const actual =
    await vi.importActual<typeof import("motion/react")>("motion/react");
  return {
    ...actual,
    useReducedMotion: () => false,
  };
});

const TURKCE_KENDIN_SORU: Soru = {
  id: "tr-kendin-1",
  no: 1,
  tur: "acik_uclu",
  govde: "Zıt anlamlı kelimeleri bulup defterine yaz.",
  kontrol: "kendin_isaretle",
  cevap_turu: "metin",
  mikro_adimlar: [
    {
      yonerge: "İlk kelime çiftini defterine yaz.",
      sokratik_ipuclari: [
        "Birbirinin tersi olan iki kelime hangisi?",
        "Büyük kelimesinin zıttı ne olabilir?",
        "Bulduğun çifti defterine yazıp kontrol et.",
      ],
    },
  ],
};

const MAT_KENDIN_ODEV: Odev = {
  surum: 1,
  ders: "matematik",
  baslik: "Defter Kontrol Testi",
  sorular: [
    {
      id: "mat-kendin-1",
      no: 1,
      tur: "acik_uclu",
      govde: "Defterine 3 eşit grup çiz ve her gruba 4 yıldız koy.",
      kontrol: "kendin_isaretle",
      cevap_turu: "metin",
      mikro_adimlar: [
        {
          yonerge: "Önce 3 daire çiz.",
          sokratik_ipuclari: [
            "Kaç daire çizmen gerekiyor?",
            "Her dairenin içine kaç yıldız koyacaksın?",
            "Çizimini bitirince defterini göster.",
          ],
        },
      ],
    },
    {
      id: "mat-kendin-2",
      no: 2,
      tur: "acik_uclu",
      govde: "İkinci soru metni.",
      kontrol: "kendin_isaretle",
      cevap_turu: "metin",
      mikro_adimlar: [
        {
          yonerge: "İkinci adımı yap.",
          sokratik_ipuclari: [
            "İpucu 1?",
            "İpucu 2?",
            "İpucu 3?",
          ],
        },
      ],
    },
  ],
};

function defterFotoYukle() {
  const girdi = screen.getByTestId("defter-dosya-girdisi");
  const dosya = new File([new Uint8Array([1, 2, 3, 4])], "defter.jpg", {
    type: "image/jpeg",
  });
  fireEvent.change(girdi, { target: { files: [dosya] } });
}

function jsonResponse(veri: unknown, status = 200) {
  return new Response(JSON.stringify(veri), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

beforeEach(() => {
  window.localStorage.clear();
  delete document.documentElement.dataset.mod;
  sesIstemci.sesIstemcisiniSifirla();
  vi.stubGlobal("speechSynthesis", { speak: vi.fn(), cancel: vi.fn() });
});

afterEach(() => {
  cleanup();
  sesIstemci.sesIstemcisiniSifirla();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Türkçe SoruKarti — elle işaretlenen sorularda defter kontrol noktası", () => {
  it("'Defterime yazdım' metni yoktur (negatif); düğme sırası Yardım iste → Sesli Oku → Defterimi kontrol et", () => {
    render(
      <SoruKarti
        soru={TURKCE_KENDIN_SORU}
        sonSoruMu={false}
        onSonraki={vi.fn()}
      />,
    );

    expect(screen.queryByText(/Defterime yazdım/i)).toBeNull();
    expect(
      screen.getByText("Cevabını defterine yaz, sonra buraya da yaz."),
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Velimle kontrol ettik" }),
    ).toBeNull();

    const dugmeler = screen.getAllByRole("button").map((b) => b.textContent?.trim());
    const yardimIdx = dugmeler.findIndex((t) => t?.includes("Yardım iste"));
    const sesliIdx = dugmeler.findIndex((t) => t?.includes("Sesli Oku"));
    const defterIdx = dugmeler.findIndex((t) =>
      t?.includes("Defterimi kontrol et"),
    );

    expect(yardimIdx).toBeGreaterThanOrEqual(0);
    expect(sesliIdx).toBeGreaterThan(yardimIdx);
    expect(defterIdx).toBeGreaterThan(sesliIdx);
  });

  it("tamam yanıtında sonraki soruya geçilebilir, olaylar yazılır ve 'Velimle kontrol ettik' görünmez (negatif)", async () => {
    oturumBaslat("turkce", Date.now());
    const onSonraki = vi.fn();

    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({
        tamam: true,
        yanit: {
          durum: "tamam",
          adim_aciklamasi: "",
          sokratik_soru: "",
          tesvik: "Zıt anlamlı kelimeleri harika bulmuşsun!",
        },
      }),
    );

    render(
      <SoruKarti
        soru={TURKCE_KENDIN_SORU}
        sonSoruMu={false}
        onSonraki={onSonraki}
      />,
    );

    defterFotoYukle();

    expect(await screen.findByText("Harika!")).toBeTruthy();
    expect(
      screen.getByText("Zıt anlamlı kelimeleri harika bulmuşsun!"),
    ).toBeTruthy();
    expect(screen.getByTestId("star-burst")).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Velimle kontrol ettik" }),
    ).toBeNull();

    const olaylar = aktifOturum()?.olaylar ?? [];
    expect(
      olaylar.some(
        (o) => o.tip === "kendin_isaretledi" && o.soru_id === "tr-kendin-1",
      ),
    ).toBe(true);
    expect(
      olaylar.some(
        (o) =>
          o.tip === "cevap_verildi" &&
          o.soru_id === "tr-kendin-1" &&
          o.dogru === true,
      ),
    ).toBe(true);

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/defter",
      expect.objectContaining({ method: "POST" }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Sonraki soru" }));
    expect(onSonraki).toHaveBeenCalledTimes(1);
  });

  it("hata_bulundu yanıtında geçilemez (negatif), deneme +1 olur ve balonda açıklama ile soru görünür", async () => {
    oturumBaslat("turkce", Date.now());
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({
        tamam: true,
        yanit: {
          durum: "hata_bulundu",
          adim_aciklamasi: "İkinci kelimenin zıt anlamını eş anlamlısıyla karıştırmışsın.",
          sokratik_soru: "Soğuk kelimesinin tam tersi hangisidir?",
          tesvik: "Çok yaklaştın!",
        },
      }),
    );

    render(
      <SoruKarti
        soru={TURKCE_KENDIN_SORU}
        sonSoruMu={false}
        onSonraki={vi.fn()}
      />,
    );

    defterFotoYukle();

    expect(
      await screen.findByText(
        "İkinci kelimenin zıt anlamını eş anlamlısıyla karıştırmışsın.",
      ),
    ).toBeTruthy();
    expect(
      screen.getByText("Soğuk kelimesinin tam tersi hangisidir?"),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Sonraki soru" })).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Velimle kontrol ettik" }),
    ).toBeNull();

    const yanlisOlaylar = (aktifOturum()?.olaylar ?? []).filter(
      (o) => o.tip === "cevap_verildi" && o.dogru === false,
    );
    expect(yanlisOlaylar).toHaveLength(1);
  });

  it("okunamadi yanıtında deneme sayılmaz (negatif) ve net fotoğraf mesajı görünür", async () => {
    oturumBaslat("turkce", Date.now());
    vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      jsonResponse({
        tamam: true,
        yanit: {
          durum: "okunamadi",
          adim_aciklamasi: "",
          sokratik_soru: "",
          tesvik: "",
        },
      }),
    );

    render(
      <SoruKarti
        soru={TURKCE_KENDIN_SORU}
        sonSoruMu={false}
        onSonraki={vi.fn()}
      />,
    );

    // 4 kez okunamadi gelse bile 3 yanlış kuralı tetiklenmemeli
    for (let i = 0; i < 4; i++) {
      defterFotoYukle();
      expect(
        await screen.findByText(
          "Fotoğraf net değil, biraz yaklaştırıp tekrar çeker misin?",
        ),
      ).toBeTruthy();
    }

    expect(screen.queryByText("Bu soruya velinle birlikte bakın.")).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Velimle kontrol ettik" }),
    ).toBeNull();
    const cevapOlaylari = (aktifOturum()?.olaylar ?? []).filter(
      (o) => o.tip === "cevap_verildi",
    );
    expect(cevapOlaylari).toHaveLength(0);
  });

  it("API 503 hatasında 'Velimle kontrol ettik' görünür ve geçirir", async () => {
    oturumBaslat("turkce", Date.now());
    const onSonraki = vi.fn();

    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse(
        {
          tamam: false,
          kod: "ag",
          mesaj: "Şu an defterine bakamadım. Biraz sonra tekrar deneyebilirsin.",
        },
        503,
      ),
    );

    render(
      <SoruKarti
        soru={TURKCE_KENDIN_SORU}
        sonSoruMu={false}
        onSonraki={onSonraki}
      />,
    );

    defterFotoYukle();

    const veliButonu = await screen.findByRole("button", {
      name: "Velimle kontrol ettik",
    });
    expect(veliButonu).toBeTruthy();

    fireEvent.click(veliButonu);
    expect(onSonraki).toHaveBeenCalledTimes(1);
    expect(
      (aktifOturum()?.olaylar ?? []).some(
        (o) => o.tip === "kendin_isaretledi" && o.soru_id === "tr-kendin-1",
      ),
    ).toBe(true);
  });

  it("3 yanlış denemeden sonra veli mesajı ve 'Velimle kontrol ettik' ile geçilebilir", async () => {
    oturumBaslat("turkce", Date.now());
    const onSonraki = vi.fn();

    vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      jsonResponse({
        tamam: true,
        yanit: {
          durum: "dogru_yolda",
          adim_aciklamasi: "İlk çift doğru ama ikincisi eksik.",
          sokratik_soru: "İkinci kelime çiftine bir daha bakar mısın?",
          tesvik: "İyi gidiyorsun!",
        },
      }),
    );

    render(
      <SoruKarti
        soru={TURKCE_KENDIN_SORU}
        sonSoruMu={false}
        onSonraki={onSonraki}
      />,
    );

    for (let i = 0; i < 3; i++) {
      defterFotoYukle();
      await waitFor(() => {
        const yanlislar = (aktifOturum()?.olaylar ?? []).filter(
          (o) => o.tip === "cevap_verildi" && o.dogru === false,
        );
        expect(yanlislar).toHaveLength(i + 1);
      });
    }

    expect(screen.getByText("Bu soruya velinle birlikte bakın.")).toBeTruthy();
    const veliButonu = screen.getByRole("button", {
      name: "Velimle kontrol ettik",
    });
    fireEvent.click(veliButonu);
    expect(onSonraki).toHaveBeenCalledTimes(1);
  });
});

describe("MatematikAkisi — elle işaretlenen sorularda defter kontrol noktası", () => {
  it("düğme sırası Yardım iste → Sesli Oku → Defterimi kontrol et ve beklerken statik mesaj gösterir", async () => {
    let coz!: (r: Response) => void;
    vi.spyOn(globalThis, "fetch").mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          coz = resolve;
        }),
    );

    render(<MatematikAkisi odev={MAT_KENDIN_ODEV} />);

    expect(screen.queryByText(/Defterime yazdım/i)).toBeNull();
    expect(screen.queryByRole("button", { name: "Yaptım" })).toBeNull();
    expect(
      screen.getByText("Cevabını defterine yaz, sonra buraya da yaz."),
    ).toBeTruthy();

    const dugmeler = screen.getAllByRole("button").map((b) => b.textContent?.trim());
    const yardimIdx = dugmeler.findIndex((t) => t?.includes("Yardım iste"));
    const sesliIdx = dugmeler.findIndex((t) => t?.includes("Sesli Oku"));
    const defterIdx = dugmeler.findIndex((t) =>
      t?.includes("Defterimi kontrol et"),
    );
    expect(yardimIdx).toBeGreaterThanOrEqual(0);
    expect(sesliIdx).toBeGreaterThan(yardimIdx);
    expect(defterIdx).toBeGreaterThan(sesliIdx);

    defterFotoYukle();
    expect(await screen.findByText("Adım defterine bakıyor…")).toBeTruthy();

    coz(
      jsonResponse({
        tamam: true,
        yanit: {
          durum: "tamam",
          adim_aciklamasi: "",
          sokratik_soru: "",
          tesvik: "Grupları harika oluşturmuşsun!",
        },
      }),
    );

    expect(await screen.findByText("Harika!")).toBeTruthy();
    expect(screen.getByText("Grupları harika oluşturmuşsun!")).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Velimle kontrol ettik" }),
    ).toBeNull();
  });

  it("API 503 hatasında MatematikAkisi 'Velimle kontrol ettik' gösterir ve geçirir", async () => {
    const olaylar: OturumOlayi[] = [];
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({ tamam: false, kod: "ag", mesaj: "Sunucu hatası" }, 503),
    );

    render(
      <MatematikAkisi odev={MAT_KENDIN_ODEV} onOlay={(o) => olaylar.push(o)} />,
    );

    defterFotoYukle();

    const veliButonu = await screen.findByRole("button", {
      name: "Velimle kontrol ettik",
    });
    fireEvent.click(veliButonu);

    expect(screen.getByText("Harika!")).toBeTruthy();
    expect(olaylar.some((o) => o.tip === "kendin_isaretledi")).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Sonraki soru" }));
    expect(screen.getByText("İkinci soru metni.")).toBeTruthy();
  });

  it("Odak modunda tamam kutlamasında StarBurst görünmez (negatif)", async () => {
    document.documentElement.dataset.mod = "odak";
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({
        tamam: true,
        yanit: {
          durum: "tamam",
          adim_aciklamasi: "",
          sokratik_soru: "",
          tesvik: "Süpersin!",
        },
      }),
    );

    render(<MatematikAkisi odev={MAT_KENDIN_ODEV} />);
    defterFotoYukle();

    expect(await screen.findByText("Harika!")).toBeTruthy();
    expect(screen.queryByTestId("star-burst")).toBeNull();
  });
});
