import { type NextRequest, NextResponse } from "next/server";
import { VELI_CEREZ_ADI, veliCereziGecerliMi } from "@/lib/veliGiris";

function korumaliYolMu(pathname: string): boolean {
  return (
    pathname === "/veli" ||
    pathname.startsWith("/veli/") ||
    pathname === "/ozet" ||
    pathname.startsWith("/ozet/")
  );
}

function kilitKapanacakYolMu(pathname: string): boolean {
  return (
    pathname === "/" ||
    pathname === "/cocuk" ||
    pathname.startsWith("/cocuk/")
  );
}

/**
 * Demo veli kilidi:
 * - `/` ve `/cocuk/**` isteklerinde veli çerezi varsa siler (rol değişince otomatik kilit).
 * - `/veli` ve `/ozet` yollarını geçerli çerez yoksa `/giris`'e yönlendirir.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (kilitKapanacakYolMu(pathname)) {
    const yanit = NextResponse.next();
    if (request.cookies.has(VELI_CEREZ_ADI)) {
      yanit.cookies.set({
        name: VELI_CEREZ_ADI,
        value: "",
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 0,
      });
    }
    return yanit;
  }

  if (!korumaliYolMu(pathname)) {
    return NextResponse.next();
  }

  const cerez = request.cookies.get(VELI_CEREZ_ADI)?.value;
  if (veliCereziGecerliMi(cerez)) {
    return NextResponse.next();
  }

  const girisUrl = new URL("/giris", request.url);
  girisUrl.searchParams.set("sonra", `${pathname}${search}`);
  return NextResponse.redirect(girisUrl);
}

export const config = {
  matcher: ["/", "/cocuk/:path*", "/veli/:path*", "/ozet/:path*"],
};
