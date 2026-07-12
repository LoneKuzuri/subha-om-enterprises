import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "en" | "ne";

const STRINGS = {
  // Nav
  home: { en: "Home", ne: "गृह" },
  products: { en: "Products", ne: "उत्पादनहरू" },
  contact: { en: "Contact", ne: "सम्पर्क" },
  cart: { en: "Cart", ne: "कार्ट" },
  myOrders: { en: "My Orders", ne: "मेरा अर्डरहरू" },
  profile: { en: "Profile", ne: "प्रोफाइल" },
  adminDashboard: { en: "Admin Dashboard", ne: "एडमिन ड्यासबोर्ड" },
  signIn: { en: "Sign in", ne: "साइन इन" },
  signOut: { en: "Sign out", ne: "साइन आउट" },
  menu: { en: "Menu", ne: "मेनु" },
  // Home
  heroBadge: { en: "Serving retailers across Nepal", ne: "नेपालभरका खुद्रा पसलहरूलाई सेवा" },
  heroTitle1: { en: "Wholesale kirana,", ne: "थोक किराना," },
  heroTitle2: { en: "delivered to your shop.", ne: "तपाईंको पसलमा पुर्‍याइन्छ।" },
  heroSubtitle: {
    en: "Order rice, oil, spices, snacks and household essentials at true wholesale prices. Confirm each order instantly on WhatsApp.",
    ne: "चामल, तेल, मसला, स्न्याक्स र घरायसी सामान वास्तविक थोक मूल्यमा अर्डर गर्नुहोस्। प्रत्येक अर्डर व्हाट्सएपमा तुरुन्तै पुष्टि गर्नुहोस्।",
  },
  browseProducts: { en: "Browse products", ne: "उत्पादनहरू हेर्नुहोस्" },
  openAccount: { en: "Open a wholesale account", ne: "थोक खाता खोल्नुहोस्" },
  fastest: { en: "Fastest confirmation", ne: "सबैभन्दा छिटो पुष्टि" },
  waTap: { en: "WhatsApp in one tap", ne: "एक ट्यापमा व्हाट्सएप" },
  feat1Title: { en: "40+ wholesale SKUs", ne: "४०+ थोक SKU" },
  feat1Desc: { en: "Curated for Nepali kirana shops.", ne: "नेपाली किराना पसलहरूका लागि चयनित।" },
  feat2Title: { en: "Bulk-ready packaging", ne: "बल्क-रेडी प्याकेजिङ" },
  feat2Desc: { en: "Sacks, cartons and cases.", ne: "बोरा, कार्टन र केसहरू।" },
  feat3Title: { en: "VAT-compliant invoices", ne: "भ्याट-अनुरूप बिल" },
  feat3Desc: { en: "Printable and PDF export.", ne: "प्रिन्ट र PDF निर्यात योग्य।" },
  shopByCategory: { en: "Shop by category", ne: "श्रेणी अनुसार किनमेल" },
  featuredDeals: { en: "Featured wholesale deals", ne: "विशेष थोक अफरहरू" },
  viewAll: { en: "View all", ne: "सबै हेर्नुहोस्" },
  gallery: { en: "Gallery", ne: "ग्यालरी" },
  gallerySubtitle: { en: "Glimpses from our store", ne: "हाम्रो पसलका झलकहरू" },
  // Products
  addToCart: { en: "Add", ne: "थप्नुहोस्" },
  outOfStock: { en: "Out of stock", ne: "स्टक छैन" },
  featured: { en: "Featured", ne: "विशेष" },
  // Footer
  tagline: { en: "Wholesale Kirana Store · Nepal", ne: "थोक किराना पसल · नेपाल" },
  allRights: { en: "All rights reserved.", ne: "सर्वाधिकार सुरक्षित।" },
  followUs: { en: "Follow us", ne: "हामीलाई फलो गर्नुहोस्" },
  // Language
  language: { en: "Language", ne: "भाषा" },
  english: { en: "English", ne: "अंग्रेजी" },
  nepali: { en: "Nepali", ne: "नेपाली" },
} as const;

export type TKey = keyof typeof STRINGS;

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  toggle: () => void;
  t: (key: TKey) => string;
  pick: (en?: string | null, ne?: string | null) => string;
};

const I18nCtx = createContext<Ctx | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    const saved = (typeof window !== "undefined" && localStorage.getItem("lang")) as Lang | null;
    if (saved === "en" || saved === "ne") setLangState(saved);
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    if (typeof window !== "undefined") localStorage.setItem("lang", l);
    if (typeof document !== "undefined") document.documentElement.lang = l;
  }, []);

  const toggle = useCallback(() => setLang(lang === "en" ? "ne" : "en"), [lang, setLang]);

  const t = useCallback((key: TKey) => STRINGS[key][lang] ?? STRINGS[key].en, [lang]);
  const pick = useCallback(
    (en?: string | null, ne?: string | null) => {
      if (lang === "ne") return (ne && ne.trim()) || en || "";
      return en || "";
    },
    [lang],
  );

  return <I18nCtx.Provider value={{ lang, setLang, toggle, t, pick }}>{children}</I18nCtx.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nCtx);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}
