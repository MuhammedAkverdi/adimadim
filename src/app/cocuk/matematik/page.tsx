import { Suspense } from "react";
import { TopBar } from "@/components/ui";
import { MatematikIstemci } from "./MatematikIstemci";

function MatematikYukleniyor() {
  return (
    <div className="min-h-screen bg-zemin">
      <TopBar />
      <main className="mx-auto flex max-w-[760px] flex-col items-center px-6 py-16 text-center">
        <p className="font-arayuz text-[22px] font-bold text-metin-ikincil">
          Ödevin hazırlanıyor...
        </p>
      </main>
    </div>
  );
}

export default function MatematikSayfasi() {
  return (
    <Suspense fallback={<MatematikYukleniyor />}>
      <MatematikIstemci />
    </Suspense>
  );
}
