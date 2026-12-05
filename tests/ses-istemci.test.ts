import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  MAKS_SES_ONBELLEK_KAYDI,
  SES_ISTEK_ZAMAN_ASIMI_MS,
  durdur,
  onYukle,
  sesHazirMi,
  sesIstemcisiniSifirla,
  sesliOku,
} from "@/lib/ses/istemci";

interface SahteAudioOrnegi {
  src: string;
  currentTime: number;
  play: ReturnType<typeof vi.fn>;
  pause: ReturnType<typeof vi.fn>;
}

describe("ses istemcisi", () => {
  let audioOrnekleri: SahteAudioOrnegi[];
  let fetchMock: ReturnType<typeof vi.fn>;
  let createObjectURLMock: ReturnType<typeof vi.fn<(obj: Blob | MediaSource) => string>>;
  let revokeObjectURLMock: ReturnType<typeof vi.fn<(url: string) => void>>;
  let speakMock: ReturnType<typeof vi.fn>;
  let cancelMock: ReturnType<typeof vi.fn>;
  let urlSayaci: number;

  const eskiFetch = globalThis.fetch;
  const eskiAudio = globalThis.Audio;
  const eskiSpeechSynthesis = globalThis.speechSynthesis;
  const eskiUtterance = globalThis.SpeechSynthesisUtterance;
  const eskiCreateObjectURL = URL.createObjectURL;
  const eskiRevokeObjectURL = URL.revokeObjectURL;

  beforeEach(() => {
    sesIstemcisiniSifirla();
    audioOrnekleri = [];
    urlSayaci = 0;

    const SahteAudio = vi.fn(function (this: SahteAudioOrnegi) {
      this.src = "";
      this.currentTime = 0;
      this.play = vi.fn().mockResolvedValue(undefined);
      this.pause = vi.fn();
      audioOrnekleri.push(this);
    });

    vi.stubGlobal("Audio", SahteAudio);

    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    createObjectURLMock = vi.fn<(obj: Blob | MediaSource) => string>(
      () => `blob:ses-${++urlSayaci}`
    );
    revokeObjectURLMock = vi.fn<(url: string) => void>();
    URL.createObjectURL = createObjectURLMock;
    URL.revokeObjectURL = revokeObjectURLMock;

    speakMock = vi.fn();
    cancelMock = vi.fn();
    vi.stubGlobal("speechSynthesis", {
      speak: speakMock,
      cancel: cancelMock,
      getVoices: vi.fn(() => []),
    });

    class SahteUtterance {
      text: string;
      lang = "";
      voice: SpeechSynthesisVoice | null = null;
      constructor(metin: string) {
        this.text = metin;
      }
    }
    vi.stubGlobal("SpeechSynthesisUtterance", SahteUtterance);
  });

  afterEach(() => {
    sesIstemcisiniSifirla();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    globalThis.fetch = eskiFetch;
    globalThis.Audio = eskiAudio;
    globalThis.speechSynthesis = eskiSpeechSynthesis;
    globalThis.SpeechSynthesisUtterance = eskiUtterance;
    URL.createObjectURL = eskiCreateObjectURL;
    URL.revokeObjectURL = eskiRevokeObjectURL;
  });

  function basariliWavYaniti(): Response {
    return new Response(new Blob([new Uint8Array([1, 2, 3, 4])], { type: "audio/wav" }), {
      status: 200,
      headers: { "content-type": "audio/wav" },
    });
  }

  it("aynı metin iki kez okunduğunda önbelleği kullanır ve tek fetch yapar", async () => {
    fetchMock.mockResolvedValueOnce(basariliWavYaniti());

    await sesliOku("İlk soruya birlikte bakalım.");
    await sesliOku("İlk soruya birlikte bakalım.");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(audioOrnekleri).toHaveLength(1);
    expect(audioOrnekleri[0].play).toHaveBeenCalledTimes(2);
    expect(audioOrnekleri[0].src).toBe("blob:ses-1");
    expect(speakMock).not.toHaveBeenCalled();
  });

  it("/api/ses 503 döndüğünde tr-TR speechSynthesis yedeğini çağırır", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ tamam: false, kod: "ag" }), { status: 503 })
    );

    await sesliOku("Birazdan devam edebiliriz.");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(speakMock).toHaveBeenCalledTimes(1);
    const ifade = speakMock.mock.calls[0][0] as { text: string; lang: string };
    expect(ifade.text).toBe("Birazdan devam edebiliriz.");
    expect(ifade.lang).toBe("tr-TR");
  });

  it("/api/ses 204 döndüğünde speechSynthesis yedeğine düşer", async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));

    await sesliOku("Demo modu konuşması");

    expect(speakMock).toHaveBeenCalledTimes(1);
    expect((speakMock.mock.calls[0][0] as { lang: string }).lang).toBe("tr-TR");
  });

  it("/api/ses 8 sn içinde yanıt vermezse zaman aşımına uğrayıp speechSynthesis yedeğini çağırır", async () => {
    vi.useFakeTimers();

    fetchMock.mockImplementationOnce(
      (_url: string, init?: RequestInit) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(new DOMException("Aborted", "AbortError"));
          });
        })
    );

    const okumaSozu = sesliOku("Yavaş yanıt testi");
    await vi.advanceTimersByTimeAsync(SES_ISTEK_ZAMAN_ASIMI_MS + 10);
    await okumaSozu;

    expect(speakMock).toHaveBeenCalledTimes(1);
    expect((speakMock.mock.calls[0][0] as { text: string }).text).toBe(
      "Yavaş yanıt testi"
    );
  });

  it("yeni okuma önceki okumayı durdurur ve tek HTMLAudioElement kullanır", async () => {
    fetchMock
      .mockResolvedValueOnce(basariliWavYaniti())
      .mockResolvedValueOnce(basariliWavYaniti());

    await sesliOku("Birinci cümle");
    audioOrnekleri[0].currentTime = 3.5;

    await sesliOku("İkinci cümle");

    expect(audioOrnekleri).toHaveLength(1);
    expect(audioOrnekleri[0].pause).toHaveBeenCalledTimes(1);
    expect(audioOrnekleri[0].currentTime).toBe(0);
    expect(audioOrnekleri[0].src).toBe("blob:ses-2");
    expect(audioOrnekleri[0].play).toHaveBeenCalledTimes(2);
  });

  it("durdur aktif sesi duraklatır ve speechSynthesis iptal eder", async () => {
    fetchMock.mockResolvedValueOnce(basariliWavYaniti());

    await sesliOku("Durdurulacak metin");
    audioOrnekleri[0].currentTime = 2;

    durdur();

    expect(audioOrnekleri[0].pause).toHaveBeenCalled();
    expect(audioOrnekleri[0].currentTime).toBe(0);
    expect(cancelMock).toHaveBeenCalled();
  });

  it("onYukle metni sessizce önbelleğe alır ve sonraki okumada yeni fetch yapmaz", async () => {
    fetchMock.mockResolvedValueOnce(basariliWavYaniti());

    await onYukle("Önden yüklenen cümle");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(audioOrnekleri).toHaveLength(0);
    expect(speakMock).not.toHaveBeenCalled();

    await sesliOku("Önden yüklenen cümle");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(audioOrnekleri).toHaveLength(1);
    expect(audioOrnekleri[0].play).toHaveBeenCalledTimes(1);
  });

  it("önbellek 40 kaydı aşınca en eski object URL'yi temizler", async () => {
    fetchMock.mockImplementation(async () => basariliWavYaniti());

    for (let i = 0; i < MAKS_SES_ONBELLEK_KAYDI + 1; i++) {
      await onYukle(`Cümle ${i}`);
    }

    expect(revokeObjectURLMock).toHaveBeenCalledTimes(1);
    expect(revokeObjectURLMock).toHaveBeenCalledWith("blob:ses-1");
  });

  it("sesHazirMi Audio veya speechSynthesis varsa true, ikisi de yoksa false döndürür", () => {
    expect(sesHazirMi()).toBe(true);

    vi.stubGlobal("Audio", undefined);
    expect(sesHazirMi()).toBe(true);

    vi.stubGlobal("speechSynthesis", undefined);
    expect(sesHazirMi()).toBe(false);
  });
});
