import { PUBLIC_TRUST } from "@/lib/facts/trust";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter, useRouterState } from "@tanstack/react-router";
import { LANG_STORAGE_KEY, langForPath, preferredLocaleRedirect } from "@/lib/locale-routes";

export type Lang = "EN" | "VI";
export type ThemeName = "midnight" | "earth" | "ivory";

type Copy = {
  nav: {
    home: string;
    about: string;
    programs: string;
    online: string;
    corporate: string;
    gallery: string;
    contact: string;
    book: string;
    freeTrial: string;
  };
  hero: {
    eyebrow: string;
    title: string[];
    sub: string;
    primary: string;
    secondary: string;
    online: string;
    trust: string[];
  };
  story: {
    eyebrow: string;
    title: string;
    intro: string;
  };
  trust: {
    eyebrow: string;
    title: string;
    sub: string;
  };
  services: {
    eyebrow: string;
    title: string;
    sub: string;
  };
  community: {
    eyebrow: string;
    title: string;
    sub: string;
  };
  contact: {
    eyebrow: string;
    title: string;
    sub: string;
    formTitle: string;
    note: string;
    submit: string;
  };
  footer: {
    newsletter: string;
    newsletterSub: string;
    subscribe: string;
  };
};

const copy: Record<Lang, Copy> = {
  EN: {
    nav: {
      home: "Home",
      about: "About",
      programs: "Programs",
      online: "Online Yoga",
      corporate: "Corporate",
      gallery: "Gallery",
      contact: "Contact",
      book: "Book Free Trial",
      freeTrial: "Free Trial",
    },
    hero: {
      eyebrow: "Authentic Indian Yoga · Live Online Worldwide",
      title: ["Live Online Yoga,", "Wherever You Are"],
      sub: "Practise live from home with a teacher who can see you and guide you in real time. Choose private, small-group, couples or family yoga.",
      primary: "Request a Free Private Demo",
      secondary: "WhatsApp Us",
      online: "Explore Online Classes",
      trust: [
        `${PUBLIC_TRUST.yearsTeaching} Years Experience`,
        `${PUBLIC_TRUST.studentsTaught} Students Guided`,
        `Students from ${PUBLIC_TRUST.countries} Countries`,
        "Classical Indian Yoga Tradition",
        "Founder & Lead Yoga Teacher",
      ],
    },
    story: {
      eyebrow: "Founder journey",
      title: "Discipline. Wellbeing. Service.",
      intro: "From India to Vietnam — a personal practice became a sanctuary for global students.",
    },
    trust: {
      eyebrow: "Trust & credibility",
      title: "Lineage you can feel.",
      sub: "Real students. Real transformation. Verified practice.",
    },
    services: {
      eyebrow: "Signature pathways",
      title: "Programs designed for outcomes.",
      sub: "Each pathway is a guided transformation with a clear next step.",
    },
    community: {
      eyebrow: "Community & celebration",
      title: "Held by people. Shaped by ritual.",
      sub: "Retreats, sunrise sessions, and milestones turn Yog Jivan into a living sanctuary.",
    },
    contact: {
      eyebrow: "Begin your journey",
      title: "Enter with a conversation.",
      sub: "Tell us your goal. We will guide you to the right practice and studio.",
      formTitle: "Private consultation",
      note: "Replies come from the Yog Jivan team on WhatsApp.",
      submit: "Send via WhatsApp",
    },
    footer: {
      newsletter: "Sanctuary notes",
      newsletterSub: "Retreats, guidance, quiet updates.",
      subscribe: "Subscribe",
    },
  },
  VI: {
    nav: {
      home: "Trang chủ",
      about: "Giới thiệu",
      programs: "Chương trình",
      online: "Yoga Online",
      corporate: "Doanh nghiệp",
      gallery: "Thư viện",
      contact: "Liên hệ",
      book: "Đặt buổi học thử",
      freeTrial: "Học thử",
    },
    hero: {
      eyebrow: "Yoga Ấn Độ chính thống · Trực tuyến toàn cầu",
      title: ["Lớp yoga trực tuyến", "với giáo viên"],
      sub: "Tập trực tiếp tại nhà cùng giáo viên Yog Jivan. Chọn yoga 1 kèm 1, lớp nhóm nhỏ, buổi tập cho hai người hoặc yoga gia đình.",
      primary: "Đăng ký buổi tập thử 1 kèm 1 miễn phí",
      secondary: "Nhắn WhatsApp",
      online: "Xem các hình thức online",
      trust: ["12+ năm tinh hoa", "10.000+ học viên đã được hướng dẫn", "20+ quốc gia"],
    },
    story: {
      eyebrow: "Hành trình người sáng lập",
      title: "Kỷ luật, sự bền bỉ và tinh thần phụng sự.",
      intro: "Từ Ấn Độ đến Việt Nam, Yog Jivan phát triển từ một hành trình tu tập cá nhân thành không gian wellness cao cấp dành cho những học viên tìm kiếm chuyển hóa, trị liệu, chiều sâu và sự kết nối.",
    },
    trust: {
      eyebrow: "Niềm tin & uy tín",
      title: "Minh chứng thực tế, nền tảng chuyên môn và chuyển hóa chân thực.",
      sub: "Một thương hiệu wellness cao cấp cần vừa chạm cảm xúc vừa tạo niềm tin mạnh mẽ. Phần này mang cả hai đến cùng lúc.",
    },
    services: {
      eyebrow: "Lộ trình đặc trưng",
      title: "Chương trình được thiết kế cho kết quả, không chỉ để tham gia.",
      sub: "Mỗi dịch vụ là một hành trình được dẫn dắt rõ ràng về lợi ích, mục tiêu và bước tiếp theo.",
    },
    community: {
      eyebrow: "Cộng đồng & lễ hội",
      title: "Một sanctuary được nuôi dưỡng bởi con người, nghi thức và những khoảnh khắc chung.",
      sub: "Retreat, lớp học ngoài trời, các sự kiện cộng đồng và dấu mốc học viên biến Yog Jivan thành một cộng đồng sống động — không chỉ là một studio yên tĩnh.",
    },
    contact: {
      eyebrow: "Bắt đầu hành trình",
      title: "Bước vào sanctuary bằng một cuộc trò chuyện.",
      sub: "Hãy chia sẻ bạn đang ở đâu trên hành trình của mình, chúng tôi sẽ dẫn bạn tới hình thức tập và trải nghiệm phù hợp nhất.",
      formTitle: "Đặt lịch tư vấn riêng",
      note: "Phản hồi cá nhân và thường rất nhanh qua WhatsApp.",
      submit: "Gửi qua WhatsApp",
    },
    footer: {
      newsletter: "Nhận bản tin sanctuary",
      newsletterSub: "Cập nhật retreat, hướng dẫn luyện tập và tin tức wellness cao cấp một cách chọn lọc.",
      subscribe: "Đăng ký",
    },
  },
};

type ContextValue = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  theme: ThemeName;
  setTheme: (theme: ThemeName) => void;
  t: Copy;
};

const Ctx = createContext<ContextValue>({
  lang: "EN",
  setLang: () => {},
  theme: "midnight",
  setTheme: () => {},
  t: copy.EN,
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const location = useRouterState({ select: (s) => s.location });
  // The URL owns the rendered language: English URLs always render English copy.
  const lang = langForPath(location.pathname);
  const [theme, setThemeState] = useState<ThemeName>("midnight");
  const checkedPreference = useRef(false);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("yj_theme") as ThemeName | null;
      if (savedTheme === "midnight" || savedTheme === "earth" || savedTheme === "ivory") setThemeState(savedTheme);
    } catch {}
  }, []);

  // Initial client mount only: honour a saved "VI" preference on an English
  // route that has a true Vietnamese counterpart. No server/IP/header redirects.
  useEffect(() => {
    if (checkedPreference.current) return;
    checkedPreference.current = true;
    try {
      const target = preferredLocaleRedirect(
        window.location.pathname,
        localStorage.getItem(LANG_STORAGE_KEY),
        window.location.search,
        window.location.hash,
      );
      if (target) router.history.replace(target);
    } catch {}
  }, [router]);

  useEffect(() => {
    if (typeof document !== "undefined") {
      // NOTE: <html lang> is owned by the URL (see src/lib/locale-routes.ts).
      document.documentElement.dataset.theme = theme;
    }
    try { localStorage.setItem("yj_theme", theme); } catch {}
  }, [theme]);

  /** Saves the preference only; navigation is done by the EN/VI links. */
  const setLang = useCallback((next: Lang) => {
    try { localStorage.setItem(LANG_STORAGE_KEY, next); } catch {}
  }, []);

  const value = useMemo<ContextValue>(() => ({
    lang,
    setLang,
    theme,
    setTheme: setThemeState,
    t: copy[lang],
  }), [lang, setLang, theme]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);
