"use client";

import { DersSayfasiIstemci } from "@/components/reading/DersSayfasiIstemci";
import demoOdev from "../../../../fixtures/sosyal-trafik.json";

export default function SosyalSayfasi() {
  return <DersSayfasiIstemci ders="sosyal" demoOdev={demoOdev} />;
}
