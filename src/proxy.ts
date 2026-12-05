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

/** Demo veli kilidi: /veli ve /ozet yollarını çerez yoksa /giris'e yönlendirir. */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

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
  matcher: ["/veli/:path*", "/ozet/:path*"],
};
