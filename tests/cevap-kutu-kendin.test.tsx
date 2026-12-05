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
  id: "tr-kutu-1",
  no: 1,
  tur: "acik_uclu",
  govde:
    "'Yaşlı adam, genç torununa masal anlattı.' Cümlesindeki zıt anlamlı iki kelimeyi bul.",
  kontrol: "kendin_isaretle",
  cevap_turu: "metin",
  mikro_adimlar: [
    {
      yonerge: "Birbirinin tersi olan iki kelimeyi bul.",
      sokratik_ipuclari: [
        "Cümlede yaşla ilgili iki kelime var mı?",
        "Yaşlı kelimesinin tersi hangisi?",
        "İki kelimeyi kutuya yazıp kontrol et.",
      ],
    },
  ],
};

const TURKCE_DOGRU_CEVAPLI_KENDIN_SORU: Soru = {
  ...TURKCE_KENDIN_SORU,
  id: "tr-kutu-yerel-1",
  dogru_cevap: "yaşlı, genç",
};

const MAT_KENDIN_ODEV: Odev = {
  surum: 1,
  ders: "matematik",
  baslik: "Cevap Kutusu Testi",
  sorular: [
    {
      id: "mat-kutu-1",
      no: 1,
      tur: "acik_uclu",
      govde: "Defterine 3 eşit grup çiz, her gruba 4 yıldız koy; toplamı yaz.",
      kontrol: "kendin_isaretle",
      cevap_turu: "metin",
      mikro_adimlar: [
        {
          yonerge: "3 grup oluştur.",
          sokratik_ipuclari: [
            "Kaç grup çizdin?",
            "Her grupta kaç yıldız var?",
            "Toplam yıldız sayısını yaz.",
          ],
        },
      ],
    },
    {
      id: "mat-kutu-2",
      no: 2,
      tur: "acik_uclu",
      govde: "İkinci matematik sorusu.",
      kontrol: "kendin_isaretle",
      cevap_turu: "sayi",
      dogru_cevap: "12",
      mikro_adimlar: [
        {
          yonerge: "Sonucu yaz.",
          sokratik_ipuclari: ["İpucu 1?", "İpucu 2?", "İpucu 3?"],
        },
      ],
    },
  ],
};

function defterCagrilari(fetchMock: { mock: { calls: unknown[][] } }) {
  return fetchMock.mock.calls.filter(([url]) => url === "/api/defter");
}

function jsonResponse(veri: unknown, status = 200) {
  return new Response(JSON.stringify(veri), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function defterFotoYukle() {
  const girdi = screen.getByTestId("defter-dosya-girdisi");
  const dosya = new File([new Uint8Array([1, 2, 3, 4])], "defter.jpg", {
    type: "image/jpeg",
  });
  fireEvent.change(girdi, { target: { files: [dosya] } });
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

describe("T40: Elle işaretlenen sorularda cevap kutusu + ikincil Defterimi kontrol et", () => {
  it("SoruKarti'nda yönerge, cevap kutusu ve birincil Kontrol et görünür; Defterimi kontrol et ikincil stildedir", () => {
    render(
      <SoruKarti
        soru={TURKCE_KENDIN_SORU}
        sonSoruMu={false}
        onSonraki={vi.fn()}
      />,
    );

    expect(
      screen.getByText("Cevabını defterine yaz, sonra buraya da yaz."),
    ).toBeTruthy();
    expect(screen.getByRole("textbox", { name: "Cevabın" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Kontrol et" })).toBeTruthy();

    const defterBtn = screen.getByRole("button", {
      name: "Defterimi kontrol et",
    });
    expect(defterBtn.className).toContain("border-cizgi");
    expect(defterBtn.className).not.toContain("bg-yesil ");
  });

  it("yazılı cevap /api/defter'e cevap alanı ile (gorsel olmadan) gider, beklerken mesaj gösterir ve tamam ile sonraki soruya geçer", async () => {
    oturumBaslat("turkce", Date.now());
    const onSonraki = vi.fn();

    let coz!: (r: Response) => void;
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation((input) => {
        if (input === "/api/defter") {
          return new Promise<Response>((resolve) => {
            coz = resolve;
          });
        }
        return Promise.resolve(new Response(null, { status: 503 }));
      });

    render(
      <SoruKarti
        soru={TURKCE_KENDIN_SORU}
        sonSoruMu={false}
        onSonraki={onSonraki}
      />,
    );

    fireEvent.change(screen.getByRole("textbox", { name: "Cevabın" }), {
      target: { value: "yaşlı ve genç" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));

    expect(await screen.findByText("Adım cevabına bakıyor…")).toBeTruthy();

    const cagrilari = defterCagrilari(fetchMock);
    expect(cagrilari).toHaveLength(1);
    const [url, init] = cagrilari[0] as [string, RequestInit | undefined];
    expect(url).toBe("/api/defter");
    expect(init?.body).toBeInstanceOf(FormData);
    const form = init?.body as FormData;
    expect(form.get("cevap")).toBe("yaşlı ve genç");
    expect(form.get("gorsel")).toBeNull();
    expect(typeof form.get("soru")).toBe("string");

    coz(
      jsonResponse({
        tamam: true,
        yanit: {
          durum: "tamam",
          adim_aciklamasi: "",
          sokratik_soru: "",
          tesvik: "Zıt anlamlı iki kelimeyi tam bulmuşsun!",
        },
      }),
    );

    expect(await screen.findByText("Harika!")).toBeTruthy();
    expect(
      screen.getByText("Zıt anlamlı iki kelimeyi tam bulmuşsun!"),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Sonraki soru" }));
    expect(onSonraki).toHaveBeenCalledTimes(1);
  });

  it("negatif: hata_bulundu yanıtında geçilmez, deneme +1 olur ve Adım balonu görünür", async () => {
    oturumBaslat("turkce", Date.now());
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({
        tamam: true,
        yanit: {
          durum: "hata_bulundu",
          adim_aciklamasi: "İki kelime de zıt anlamlı değil.",
          sokratik_soru: "Yaşlı kelimesinin tam tersi cümlede hangisi?",
          tesvik: "Bir kez daha deneyelim!",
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

    fireEvent.change(screen.getByRole("textbox", { name: "Cevabın" }), {
      target: { value: "adam masal" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));

    expect(
      await screen.findByText("İki kelime de zıt anlamlı değil."),
    ).toBeTruthy();
    expect(
      screen.getByText("Yaşlı kelimesinin tam tersi cümlede hangisi?"),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Sonraki soru" })).toBeNull();

    const yanlislar = (aktifOturum()?.olaylar ?? []).filter(
      (o) => o.tip === "cevap_verildi" && o.dogru === false,
    );
    expect(yanlislar).toHaveLength(1);
  });

  it("negatif: boş cevapta API çağrılmaz, deneme sayılmaz ve uyarı gösterilir", () => {
    oturumBaslat("turkce", Date.now());
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(null, { status: 503 }));

    render(
      <SoruKarti
        soru={TURKCE_KENDIN_SORU}
        sonSoruMu={false}
        onSonraki={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByRole("textbox", { name: "Cevabın" }), {
      target: { value: "   " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));

    expect(screen.getByText("Cevabı kutuya yazar mısın?")).toBeTruthy();
    expect(defterCagrilari(fetchMock)).toHaveLength(0);
    expect(aktifOturum()?.olaylar ?? []).toHaveLength(0);
  });

  it("negatif: dogru_cevap varken yerel kontrol doğruysa API çağrılmaz ve geçilir", () => {
    oturumBaslat("turkce", Date.now());
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(null, { status: 503 }));
    const onSonraki = vi.fn();

    render(
      <SoruKarti
        soru={TURKCE_DOGRU_CEVAPLI_KENDIN_SORU}
        sonSoruMu={false}
        onSonraki={onSonraki}
      />,
    );

    fireEvent.change(screen.getByRole("textbox", { name: "Cevabın" }), {
      target: { value: "Yaşlı, Genç" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));

    expect(defterCagrilari(fetchMock)).toHaveLength(0);
    expect(screen.getByText("Harika!")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Sonraki soru" }));
    expect(onSonraki).toHaveBeenCalledTimes(1);
  });

  it("yazılı cevap ile fotoğraf yolu aynı 3 yanlış sayacını paylaşır ve fotoğraf yolu hâlâ çalışır", async () => {
    oturumBaslat("turkce", Date.now());
    vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      jsonResponse({
        tamam: true,
        yanit: {
          durum: "hata_bulundu",
          adim_aciklamasi: "Tekrar bakalım.",
          sokratik_soru: "Hangi iki kelime birbirinin tersi?",
          tesvik: "Devam et!",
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

    // 2 yanlış yazılı cevap
    for (let i = 0; i < 2; i++) {
      fireEvent.change(screen.getByRole("textbox", { name: "Cevabın" }), {
        target: { value: `yanlis-${i}` },
      });
      fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));
      await waitFor(() => {
        const yanlislar = (aktifOturum()?.olaylar ?? []).filter(
          (o) => o.tip === "cevap_verildi" && o.dogru === false,
        );
        expect(yanlislar).toHaveLength(i + 1);
      });
    }

    // 3. yanlış fotoğraf yolundan → kilitlenir
    defterFotoYukle();
    expect(
      await screen.findByText("Bu soruya velinle birlikte bakın."),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Velimle kontrol ettik" }),
    ).toBeTruthy();
  });

  it("yazılı cevapta API 503 hatasında sakin mesaj ve 'Velimle kontrol ettik' görünür", async () => {
    const onSonraki = vi.fn();
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse(
        {
          tamam: false,
          kod: "ag",
          mesaj: "Şu an cevabına bakamadım. Biraz sonra tekrar deneyebilirsin.",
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

    fireEvent.change(screen.getByRole("textbox", { name: "Cevabın" }), {
      target: { value: "yaşlı genç" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));

    const veliBtn = await screen.findByRole("button", {
      name: "Velimle kontrol ettik",
    });
    fireEvent.click(veliBtn);
    expect(onSonraki).toHaveBeenCalledTimes(1);
  });

  it("MatematikAkisi'nda cevap kutusu, boş kontrol, yazılı cevap /api/defter, yerel kontrol ve ikincil Defterimi kontrol et çalışır", async () => {
    const olaylar: OturumOlayi[] = [];
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({
        tamam: true,
        yanit: {
          durum: "tamam",
          adim_aciklamasi: "",
          sokratik_soru: "",
          tesvik: "Harika hesaplamışsın!",
        },
      }),
    );

    render(
      <MatematikAkisi odev={MAT_KENDIN_ODEV} onOlay={(o) => olaylar.push(o)} />,
    );

    // İkincil stil kontrolü
    const defterBtn = screen.getByRole("button", {
      name: "Defterimi kontrol et",
    });
    expect(defterBtn.className).toContain("border-cizgi");
    expect(defterBtn.className).not.toContain("bg-yesil ");

    // Boş cevap: API çağrılmaz
    fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));
    expect(screen.getByText("Cevabı kutuya yazar mısın?")).toBeTruthy();
    expect(defterCagrilari(fetchMock)).toHaveLength(0);

    // Yazılı cevap: /api/defter cevap alanı ile
    fireEvent.change(screen.getByLabelText("Cevabın"), {
      target: { value: "12 yıldız" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));

    expect(await screen.findByText("Harika!")).toBeTruthy();
    const ilkCagrilari = defterCagrilari(fetchMock);
    expect(ilkCagrilari).toHaveLength(1);
    const form = (ilkCagrilari[0][1] as RequestInit | undefined)?.body as FormData;
    expect(form.get("cevap")).toBe("12 yıldız");
    expect(form.get("gorsel")).toBeNull();

    // 2. soru: dogru_cevap="12" yerel kontrol -> API çağrılmaz
    fireEvent.click(screen.getByRole("button", { name: "Sonraki soru" }));
    expect(screen.getByText("İkinci matematik sorusu.")).toBeTruthy();

    fetchMock.mockClear();
    fireEvent.change(screen.getByLabelText("Cevabın"), {
      target: { value: "12" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kontrol et" }));

    expect(defterCagrilari(fetchMock)).toHaveLength(0);
    expect(screen.getByText("Harika!")).toBeTruthy();
    expect(
      olaylar.some((o) => o.tip === "cevap_verildi" && o.soru_id === "mat-kutu-2"),
    ).toBe(true);
  });
});
