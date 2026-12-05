"use client";

import { DersSayfasiIstemci } from "@/components/reading/DersSayfasiIstemci";
import demoOdev from "../../../../fixtures/turkce-okuma.json";

export default function TurkceSayfasi() {
  return <DersSayfasiIstemci ders="turkce" demoOdev={demoOdev} />;
}
