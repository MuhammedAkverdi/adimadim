import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DELETE, POST } from "@/app/api/veli-giris/route";
import {
  VELI_CEREZ_ADI,
  VELI_CEREZ_DEGERI,
  VELI_CEREZ_SURESI_SN,
  veliBilgisiDogrula,
} from "@/lib/veliGiris";
import { config as proxyConfig, proxy } from "@/proxy";

describe("veliGiris — demo veli kilidi doğrulama", () => {
  const eskiKullanici = process.env.VELI_KULLANICI;
  const eskiSifre = process.env.VELI_SIFRE;

  beforeEach(() => {
    delete process.env.VELI_KULLANICI;
    delete process.env.VELI_SIFRE;
  });

  afterEach(() => {
    if (eskiKullanici === undefined) delete process.env.VELI_KULLANICI;
    else process.env.VELI_KULLANICI = eskiKullanici;

    if (eskiSifre === undefined) delete process.env.VELI_SIFRE;
    else process.env.VELI_SIFRE = eskiSifre;
  });

  it("varsayılan admin/admin bilgilerini kabul eder", () => {
    expect(veliBilgisiDogrula("admin", "admin")).toBe(true);
  });

  it("veli çerez süresi 30 dakika (1800 sn) olmalıdır", () => {
    expect(VELI_CEREZ_SURESI_SN).toBe(1800);
  });

  it("yanlış şifre, yanlış kullanıcı ve boş değerleri reddeder (negatif)", () => {
    expect(veliBilgisiDogrula("admin", "yanlis")).toBe(false);
    expect(veliBilgisiDogrula("yanlis", "admin")).toBe(false);
    expect(veliBilgisiDogrula("", "admin")).toBe(false);
    expect(veliBilgisiDogrula("admin", "")).toBe(false);
    expect(veliBilgisiDogrula("", "")).toBe(false);
  });

  it("ortam değişkenleri tanımlıysa onları kullanır", () => {
    process.env.VELI_KULLANICI = "veli-ozel";
    process.env.VELI_SIFRE = "gizli-123";

    expect(veliBilgisiDogrula("veli-ozel", "gizli-123")).toBe(true);
    expect(veliBilgisiDogrula("admin", "admin")).toBe(false);
  });
});

describe("/api/veli-giris — giriş ve çıkış API", () => {
  const eskiKullanici = process.env.VELI_KULLANICI;
  const eskiSifre = process.env.VELI_SIFRE;

  beforeEach(() => {
    delete process.env.VELI_KULLANICI;
    delete process.env.VELI_SIFRE;
  });

  afterEach(() => {
    if (eskiKullanici === undefined) delete process.env.VELI_KULLANICI;
    else process.env.VELI_KULLANICI = eskiKullanici;

    if (eskiSifre === undefined) delete process.env.VELI_SIFRE;
    else process.env.VELI_SIFRE = eskiSifre;
  });

  it("doğru bilgilerde 200 döner ve httpOnly adimadim_veli çerezi yazar", async () => {
    const istek = new NextRequest("http://localhost:3000/api/veli-giris", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kullanici: "admin", sifre: "admin" }),
    });

    const yanit = await POST(istek);
    expect(yanit.status).toBe(200);

    const setCookie = yanit.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain(`${VELI_CEREZ_ADI}=`);
    expect(setCookie.toLowerCase()).toContain("httponly");
    expect(setCookie.toLowerCase()).toContain("samesite=lax");
    expect(setCookie).toContain("Path=/");
    expect(setCookie).toContain("Max-Age=1800");
  });

  it("yanlış bilgilerde 401 döner ve çerez yazmaz (negatif)", async () => {
    const istek = new NextRequest("http://localhost:3000/api/veli-giris", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kullanici: "admin", sifre: "hatali" }),
    });

    const yanit = await POST(istek);
    expect(yanit.status).toBe(401);
    expect(yanit.headers.get("set-cookie")).toBeNull();
  });

  it("bozuk JSON gövdesinde 400 döner (negatif)", async () => {
    const istek = new NextRequest("http://localhost:3000/api/veli-giris", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bozuk-json",
    });

    const yanit = await POST(istek);
    expect(yanit.status).toBe(400);
    expect(yanit.headers.get("set-cookie")).toBeNull();
  });

  it("DELETE isteği çerezi siler", async () => {
    const yanit = await DELETE();
    expect(yanit.status).toBe(200);

    const setCookie = yanit.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain(`${VELI_CEREZ_ADI}=`);
    expect(setCookie).toContain("Max-Age=0");
  });
});

describe("proxy — veli yolları koruması", () => {
  it("çerezsiz /veli isteğini /giris?sonra=%2Fveli adresine yönlendirir", () => {
    const istek = new NextRequest("http://localhost:3000/veli");
    const yanit = proxy(istek);

    expect(yanit.status).toBe(307);
    expect(yanit.headers.get("location")).toBe(
      "http://localhost:3000/giris?sonra=%2Fveli",
    );
  });

  it("çerezsiz /ozet isteğini /giris?sonra=%2Fozet adresine yönlendirir", () => {
    const istek = new NextRequest("http://localhost:3000/ozet");
    const yanit = proxy(istek);

    expect(yanit.status).toBe(307);
    expect(yanit.headers.get("location")).toBe(
      "http://localhost:3000/giris?sonra=%2Fozet",
    );
  });

  it("geçerli çerezli /veli isteğini geçirir", () => {
    const istek = new NextRequest("http://localhost:3000/veli", {
      headers: { cookie: `${VELI_CEREZ_ADI}=${VELI_CEREZ_DEGERI}` },
    });
    const yanit = proxy(istek);

    expect(yanit.status).toBe(200);
    expect(yanit.headers.get("location")).toBeNull();
  });

  it("/cocuk ve / yollarını çerezsiz geçirir, çerez yazmaz (negatif)", () => {
    const cocukIstek = new NextRequest("http://localhost:3000/cocuk");
    const cocukYanit = proxy(cocukIstek);
    expect(cocukYanit.status).toBe(200);
    expect(cocukYanit.headers.get("location")).toBeNull();
    expect(cocukYanit.headers.get("set-cookie")).toBeNull();

    const anaIstek = new NextRequest("http://localhost:3000/");
    const anaYanit = proxy(anaIstek);
    expect(anaYanit.status).toBe(200);
    expect(anaYanit.headers.get("location")).toBeNull();
    expect(anaYanit.headers.get("set-cookie")).toBeNull();
  });

  it("çerezli /cocuk, /cocuk/matematik ve / isteklerinde veli çerezini siler", () => {
    for (const yol of ["/", "/cocuk", "/cocuk/matematik"]) {
      const istek = new NextRequest(`http://localhost:3000${yol}`, {
        headers: { cookie: `${VELI_CEREZ_ADI}=${VELI_CEREZ_DEGERI}` },
      });
      const yanit = proxy(istek);

      expect(yanit.status).toBe(200);
      expect(yanit.headers.get("location")).toBeNull();
      const setCookie = yanit.headers.get("set-cookie") ?? "";
      expect(setCookie).toContain(`${VELI_CEREZ_ADI}=`);
      expect(setCookie).toContain("Max-Age=0");
    }
  });

  it("çerezli /fiyatlar ve /tanitim isteklerinde çerezi silmez (negatif)", () => {
    for (const yol of ["/fiyatlar", "/tanitim"]) {
      const istek = new NextRequest(`http://localhost:3000${yol}`, {
        headers: { cookie: `${VELI_CEREZ_ADI}=${VELI_CEREZ_DEGERI}` },
      });
      const yanit = proxy(istek);

      expect(yanit.status).toBe(200);
      expect(yanit.headers.get("location")).toBeNull();
      expect(yanit.headers.get("set-cookie")).toBeNull();
    }
  });

  it("proxy matcher /, /cocuk/:path*, /veli/:path* ve /ozet/:path* yollarını kapsar", () => {
    expect(proxyConfig.matcher).toEqual([
      "/",
      "/cocuk/:path*",
      "/veli/:path*",
      "/ozet/:path*",
    ]);
  });
});
