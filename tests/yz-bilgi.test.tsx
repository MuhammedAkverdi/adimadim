import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CocukKarsilamaSayfasi from "@/app/cocuk/page";
import { AdimaAnlat, AdimBalonu, MatematikAkisi } from "@/components/child";
import {
  canliIpucuDetayliIste,
  canliIpucuIste,
  veliYonlendirmeTemizle,
} from "@/components/child/canliAi";
import { odevDogrula } from "@/lib/schema";
import type { Odev } from "@/lib/types";
import demoMatematikJson from "../fixtures/matematik-bolme.json";

const demoSonuc = odevDogrula(demoMatematikJson);
if (!demoSonuc.ok) {
  throw new Error("Demo matematik fixture geçersiz.");
}
const DEMO_ODEV: Odev = demoSonuc.odev;

vi.mock("motion/react", async () => {
  const actual =
    await vi.importActual<typeof import("motion/react")>("motion/react");
  return {
    ...actual,
    useReducedMotion: () => false,
  };
});

beforeEach(() => {
  window.localStorage.clear();
  delete document.documentElement.dataset.mod;
  veliYonlendirmeTemizle();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  veliYonlendirmeTemizle();
});

describe("Yapay zekâ bilgisi gösterimi", () => {
  it("Adım'a anlat açılınca 'Adım bir yapay zekâ yardımcısıdır.' metni görünür ve her açılışta korunur", () => {
    const onAcikDegis = vi.fn();
    const { rerender } = render(
      <AdimaAnlat acik={false} onAcikDegis={onAcikDegis} onGonder={vi.fn()} />,
    );

    expect(screen.queryByTestId("yz-bilgi-satiri")).toBeNull();

    rerender(
      <AdimaAnlat acik={true} onAcikDegis={onAcikDegis} onGonder={vi.fn()} />,
    );
    expect(
      screen.getByText(
        "Adım bir yapay zekâ yardımcısıdır. Ödevinde sana yardım eder.",
      ),
    ).toBeTruthy();

    rerender(
      <AdimaAnlat acik={false} onAcikDegis={onAcikDegis} onGonder={vi.fn()} />,
    );
    rerender(
      <AdimaAnlat acik={true} onAcikDegis={onAcikDegis} onGonder={vi.fn()} />,
    );
    expect(
      screen.getByText(/Adım bir yapay zekâ yardımcısıdır\./),
    ).toBeTruthy();
  });

  it("/cocuk karşılamasında 'yapay zekâ yardımcısıyım' metni normal ve odak modunda bir kez görünür", () => {
    render(<CocukKarsilamaSayfasi />);
    expect(screen.getAllByText(/yapay zekâ yardımcısıyım/i)).toHaveLength(1);
    expect(
      screen.getByText("Ben Adım, bir yapay zekâ yardımcısıyım."),
    ).toBeTruthy();

    cleanup();
    document.documentElement.dataset.mod = "odak";
    render(<CocukKarsilamaSayfasi />);
    expect(screen.getAllByText(/yapay zekâ yardımcısıyım/i)).toHaveLength(1);
  });
});

describe("Veli yönlendirmesi (AdimBalonu ve canliAi)", () => {
  it("yonlendirme: 'veli' yanıtında balonda metin, veli simgesi ve 'Velime göstereceğim' düğmesi görünür; basınca balon kapanır ve akış devam eder", async () => {
    const veliMesaji =
      "Bunu velinle paylaşman çok iyi olur. İstersen birlikte bakalım.";

    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          tamam: true,
          yanit: veliMesaji,
          yonlendirme: "veli",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    render(<MatematikAkisi odev={DEMO_ODEV} demoModu={false} />);

    fireEvent.click(screen.getByRole("button", { name: "Yardım iste" }));
    fireEvent.click(screen.getByRole("button", { name: "Adım'a anlat" }));

    expect(
      screen.getByText(/Adım bir yapay zekâ yardımcısıdır\./),
    ).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Nasıl düşündüğünü yaz"), {
      target: { value: "Bugün çok üzgünüm" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Gönder" }));

    await waitFor(() => {
      expect(screen.getByText(veliMesaji)).toBeTruthy();
    });

    expect(screen.getByTestId("veli-yonlendirme-ikon")).toBeTruthy();
    const veliBtn = screen.getByRole("button", {
      name: "Velime göstereceğim",
    });
    expect(veliBtn).toBeTruthy();

    fireEvent.click(veliBtn);
    expect(screen.queryByTestId("adim-balonu")).toBeNull();

    // Akış devam eder: cevap kutusu hâlâ açık ve kilitli değil
    const cevapKutusu = screen.getByLabelText("Cevabın") as HTMLInputElement;
    expect(cevapKutusu.disabled).toBe(false);
  });

  it("odak modunda da veli yönlendirmesi simgesi, düğmesi ve sesli okuma çalışır", () => {
    document.documentElement.dataset.mod = "odak";
    const onSesliOku = vi.fn();
    const onKapat = vi.fn();
    const mesaj = "Bu konuyu velinle konuşabilirsin.";

    render(
      <AdimBalonu
        mesaj={mesaj}
        yonlendirme="veli"
        onSesliOku={onSesliOku}
        onKapat={onKapat}
      />,
    );

    expect(screen.getByTestId("veli-yonlendirme-ikon")).toBeTruthy();
    expect(screen.getByText(mesaj)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Dinle" }));
    expect(onSesliOku).toHaveBeenCalledWith(mesaj);

    fireEvent.click(
      screen.getByRole("button", { name: "Velime göstereceğim" }),
    );
    expect(onKapat).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("adim-balonu")).toBeNull();
  });

  it("negatif: normal yanıtta 'Velime göstereceğim' düğmesi ve veli simgesi yoktur", () => {
    render(
      <AdimBalonu mesaj="Grupları tek tek sayıp yeniden kontrol edelim mi?" />,
    );

    expect(screen.getByTestId("adim-balonu")).toBeTruthy();
    expect(screen.queryByTestId("veli-yonlendirme-ikon")).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Velime göstereceğim" }),
    ).toBeNull();
  });

  it("negatif: yonlendirme alanı olmayan eski /api/ipucu yanıt şekli çökmeden çalışır", async () => {
    const eskiYanit = "Sayıları parmaklarınla sayarak deneyelim mi?";
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          tamam: true,
          yanit: eskiYanit,
          yanilgi_turu: "islem",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    const detay = await canliIpucuDetayliIste({
      soru: DEMO_ODEV.sorular[0],
      cocugunCevabi: "7",
    });
    expect(detay).toEqual({ yanit: eskiYanit });

    render(<AdimBalonu mesaj={detay?.yanit} />);
    expect(screen.getByText(eskiYanit)).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Velime göstereceğim" }),
    ).toBeNull();
  });

  it("negatif: bilinmeyen yonlendirme değeri yok sayılır ve normal balon gösterilir", async () => {
    const mesaj = "Birlikte ilk adıma bakalım mı?";
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          tamam: true,
          yanit: mesaj,
          yonlendirme: "gecersiz",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    const yanit = await canliIpucuIste({
      soru: DEMO_ODEV.sorular[0],
      cocugunAnlattigi: "Nasıl yapacağımı bilemedim",
    });
    expect(yanit).toBe(mesaj);

    render(<AdimBalonu mesaj={yanit} />);
    expect(screen.getByText(mesaj)).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Velime göstereceğim" }),
    ).toBeNull();
  });
});
