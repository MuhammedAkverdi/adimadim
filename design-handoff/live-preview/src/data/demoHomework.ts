import type {
  ExtractedHomework,
  FocusBlock,
  MathProblem,
  ParentInsight,
  PricingPlan,
  ReadingPassage,
  RecentSessionItem,
  SessionStats,
  TurkishQuestion,
} from '../types';

export const CHILD_PROFILE = {
  name: 'Elif',
  gradeLabel: '3. sınıf',
  parentInitials: 'AY',
  planLabel: 'Aile Planı · 149 TL/ay',
};

export const DEMO_EXTRACTED_HOMEWORK: ExtractedHomework = {
  childName: 'Elif',
  gradeLabel: '3. sınıf',
  sourceLabel: 'Ödev Sayfası · 14 Mayıs',
  tasks: [
    {
      id: 'math1',
      subject: 'Matematik',
      title: '14 elma + 9 armut: Toplam meyve sayısını bul',
      durationHint: '~4 dk',
    },
    {
      id: 'reading',
      subject: 'Türkçe',
      title: 'Nasrettin Hoca’nın Eşeği (6 cümle okuma)',
      durationHint: '~4 dk',
    },
    {
      id: 'turkish_q',
      subject: 'Türkçe',
      title: 'Okuduğunu anlama: Kanıt cümlesiyle soruyu çöz',
      durationHint: '~3 dk',
    },
    {
      id: 'math2',
      subject: 'Matematik',
      title: '23 meyveden 7’si verildi: Kalan meyveyi bul',
      durationHint: '~3 dk',
    },
  ],
};

export const MATH_PROBLEM_1: MathProblem = {
  id: 'math1',
  taskNumber: 1,
  badge: 'Görev 1 · Matematik · Adım 1 / 2',
  title: 'Önce toplam meyveyi bulalım.',
  instruction: '14 elma ile 9 armudu defterine alt alta yaz ve topla.',
  notebookTip: 'Bulduğun sayıyı defterinde kutu içine al; bir sonraki soruda kullanacağız!',
  operator: '+',
  leftGroup: { label: 'Elma', count: 14, icon: 'apple' },
  rightGroup: { label: 'Armut', count: 9, icon: 'pear' },
  correctAnswer: 23,
  hints: [
    'Elmaları ve armutları bir sepete koyuyoruz. Yani toplama işlemi yapacağız!',
    'Defterine 14’ün altına 9 yaz. Önce birler basamağını topla: 4 ile 9 kaç eder?',
    '4 + 9 = 13 eder. 3’ü aşağı yaz, 1 onluğu yanına ekle: 1 + 1 onluk kaç olur?',
  ],
  warmErrorMessages: [
    'Çok yaklaştın! Defterinde 14’ün üstüne parmağınla 9 tane daha saymayı dener misin?',
    'Sorun değil, birlikte bakalım! İstersen alttan "İpucu iste" butonuna dokunabilirsin.',
  ],
};

export const READING_PASSAGE: ReadingPassage = {
  id: 'reading',
  taskNumber: 2,
  badge: 'Görev 2 · Türkçe · Okuduğunu Anlama',
  title: 'Nasrettin Hoca’nın Eşeği',
  sentences: [
    'Bir gün Nasrettin Hoca’nın eşeği çalınmış.',
    'Can sıkıntısı içinde durumu komşularına anlatınca her kafadan bir ses çıkmaya başlamış.',
    'Kimi “Ahırın kapısını iyi kilitleseydin.” demiş, kimi “Gece neden uyanmadın?” diye sormuş.',
    'Herkes suçu Hoca’da buluyormuş ama kimse hırsızdan söz etmiyormuş.',
    'Sonunda Hoca dayanamayıp gülümsemiş ve komşularına dönmüş.',
    '“İyi güzel de dostlar, bu işte hırsızın hiç mi suçu yok?” demiş.',
  ],
};

export const TURKISH_QUESTION: TurkishQuestion = {
  id: 'turkish_q',
  taskNumber: 3,
  badge: 'Görev 3 · Türkçe · Anlama Sorusu',
  question: 'Nasrettin Hoca’nın neyi çalınmış?',
  options: [
    { key: 'A', text: 'Kilidi' },
    { key: 'B', text: 'Eşeği' },
    { key: 'C', text: 'Kapısı' },
  ],
  correctKey: 'B',
  evidenceSentenceIndex: 0,
  evidenceSentence: '“Bir gün Nasrettin Hoca’nın eşeği çalınmış.”',
  hints: [
    'Hikâyenin en başına, ilk cümleye geri dönüp bakalım. Olay neyle başlamıştı?',
    'İpucu 1. cümlede saklı: “Bir gün Nasrettin Hoca’nın ______ çalınmış.”',
    'Kanıt cümlesini birlikte okuyalım: “Bir gün Nasrettin Hoca’nın eşeği çalınmış.”',
  ],
  warmErrorMessage:
    'Hemen tekrar bakalım! Cevap hikâyenin ilk cümlesinde saklı. İstersen "İpucu iste"ye dokun.',
};

export const MATH_PROBLEM_2: MathProblem = {
  id: 'math2',
  taskNumber: 4,
  badge: 'Görev 4 · Matematik · Adım 2 / 2',
  title: 'Şimdi kalan meyveyi bulalım.',
  instruction: 'Defterindeki kutuda 23 vardı. 7 tanesini komşulara verirsek kaç meyve kalır?',
  notebookTip: 'Defterine 23’ün altına 7 yaz, eksildiği için çıkarma işareti (–) koy.',
  operator: '-',
  leftGroup: { label: 'Toplam Meyve', count: 23, icon: 'basket' },
  rightGroup: { label: 'Verilen Elma', count: 7, icon: 'apple' },
  correctAnswer: 16,
  hints: [
    'Meyvelerin bir kısmını komşulara verdik, yani meyveler azaldı. Hangi işlemi yaparız?',
    '23’ten geriye doğru 7 adım sayabilirsin ya da 23’ün altındaki 7’yi çıkarabilirsin.',
    '3’ten 7 çıkmaz, komşudan 1 onluk alırız: 13’ten 7 çıkınca 6 kalır. Onlukta kaç kaldı?',
  ],
  warmErrorMessages: [
    'Çok güzel deneme! 23’ten geriye 7 adım parmakla sayıp tekrar deneyelim mi?',
    'Az kaldı! Dilersen "İpucu iste"ye dokun, Adım adım birlikte çözelim.',
  ],
};

export const DEFAULT_SESSION_STATS: SessionStats = {
  tasksCompleted: 4,
  totalTasks: 4,
  hintsUsed: 2,
  breaksTaken: 1,
  elapsedMinutes: 14,
  hadMathNoteSuccess: true,
};

export const DEFAULT_FOCUS_BLOCKS: FocusBlock[] = [
  { label: '4 dk', minutes: 4, type: 'focus' },
  { label: '5 dk', minutes: 5, type: 'focus' },
  { label: '60 sn', minutes: 1, type: 'break' },
  { label: '3 dk', minutes: 3, type: 'focus' },
  { label: '60 sn', minutes: 1, type: 'break' },
  { label: '2 dk', minutes: 2, type: 'focus' },
];

export const ANSWER_SHIELD_SUMMARY =
  '4 görev şemadan geçti · 12 ipucu kodla denetlendi · 0 sızıntı · Fotoğraf saklanmadı';

export const DEMO_NOTEBOOK_CHECK = {
  sampleLabel: 'Örnek defter sayfası (el yazısı)',
  detectedStep: 'Birler basamağı toplama adımı',
  socraticQuestion:
    'Defterindeki birler basamağı adımına birlikte bakalım: 4 ile 9’u toplarken elde oluşan 1 onluğu onlar basamağına eklemeyi hatırladın mı?',
  badge: 'Cevap Kalkanı · 0 sızıntı',
};

export const DEMO_TELL_ADIM_RESPONSE =
  'Çok güzel düşünmüşsün! Önce büyük sayıdan başlayıp küçük sayıyı üstüne saymak harika bir yol. Peki 14’ün üstüne 9 parmak sayarken 20’ye gelince kaç parmağın kalıyor?';

export const PRICING_PLANS: PricingPlan[] = [
  {
    id: 'ucretsiz',
    name: 'Ücretsiz',
    priceLabel: '0 TL',
    description: 'AdımAdım’ı evde denemek için temel plan.',
    features: [
      'Haftada 3 ödev oturumu',
      'Matematik, Türkçe, Fen ve Sosyal tek kart akışı',
      '3 kademeli Sokratik ipuçları (0 cevap sızıntısı)',
      'Odak (DEHB) modu ve cihazda gizlilik',
    ],
  },
  {
    id: 'aile_aylik',
    name: 'Aile',
    priceLabel: '149 TL / ay',
    badge: 'Önerilen',
    highlighted: true,
    description: 'Her akşam sakin ödev rutini için sınırsız kullanım.',
    features: [
      'Sınırsız haftalık ödev oturumu',
      'Defterimi Göster (el yazısı adım kontrolü)',
      'Adım’a Anlat (sesli düşünce eşlikçisi)',
      'Akşam veli özeti ve Adım’ın Notu içgörüleri',
    ],
  },
  {
    id: 'aile_yillik',
    name: 'Aile Yıllık',
    priceLabel: '1.290 TL / yıl',
    badge: '%28 tasarruf',
    description: 'Tüm okul yılı boyunca kesintisiz ve avantajlı plan.',
    features: [
      'Sınırsız haftalık ödev oturumu',
      'Aylık plana göre 498 TL avantaj',
      'Defterimi Göster + Adım’a Anlat + Veli İçgörüleri',
      'Odak (DEHB) modu ve cihazda gizlilik',
    ],
  },
];

export const DEMO_PARENT_INSIGHT: ParentInsight = {
  gucluYan:
    'Tek adımlı yönergelerde ve Türkçe kanıt cümlesi bulmada dikkatini kesintisiz korudu.',
  zorlanilanKonu:
    'İki basamaklı toplama/çıkarma işlemlerinde ara sonucu akılda tutmakta zorlandı; deftere kutu içine yazınca kendi çözdü.',
  yarinOyunOnerisi:
    'Yarın mutfakta 5 dakikalık "Kutu Sayı" oyunu oynayın: küçük bir toplamı önce yüksek sesle söyleyip kağıda yazsın, sonra ikinci adımı yapsın.',
};

export const DEMO_RECENT_SESSIONS: RecentSessionItem[] = [
  {
    id: 's-1',
    dateLabel: 'Bugün · 19:14',
    subject: 'Matematik',
    scoreLabel: '4 / 4 doğru',
  },
  {
    id: 's-2',
    dateLabel: 'Dün · 18:45',
    subject: 'Türkçe',
    scoreLabel: '6 / 6 doğru',
  },
  {
    id: 's-3',
    dateLabel: 'Pazartesi · 19:05',
    subject: 'Fen',
    scoreLabel: '3 / 4 doğru',
    note: '1 mola',
  },
];
