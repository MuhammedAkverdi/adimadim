"use client";

import { DersSayfasiIstemci } from "@/components/reading/DersSayfasiIstemci";
import demoOdev from "../../../../fixtures/fen-canlilar.json";

export default function FenSayfasi() {
  return <DersSayfasiIstemci ders="fen" demoOdev={demoOdev} />;
}
