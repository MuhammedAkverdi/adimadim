import type { Metadata } from "next";
import { Andika, Baloo_2, Nunito } from "next/font/google";
import "./globals.css";

const baloo2 = Baloo_2({
  subsets: ["latin", "latin-ext"],
  weight: ["700", "800"],
  variable: "--font-baloo-2",
});

const nunito = Nunito({
  subsets: ["latin", "latin-ext"],
  weight: ["600", "700", "800"],
  variable: "--font-nunito",
});

const andika = Andika({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "700"],
  variable: "--font-andika",
});

export const metadata: Metadata = {
  title: "AdımAdım",
  description:
    "İlkokul öğrencileri için sakin, adım adım ödev çalışma arkadaşı.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="tr"
      className={`${baloo2.variable} ${nunito.variable} ${andika.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-zemin text-metin-ana font-arayuz">
        {children}
      </body>
    </html>
  );
}
