import { createFileRoute } from "@tanstack/react-router";
import { ViHero, ViSection, ViTrustStrip, ViStudioCards, ViEnquiryCTA, ViPageNav } from "@/components/site/vi/ViParts";
import { hreflangLinks, PAIR_HOME, SITE_ORIGIN } from "@/lib/locale-routes";
import { ONLINE_CLASS } from "@/lib/facts/online-class";
import { AREA_PHRASE_VI } from "@/lib/facts/vi-copy";
import { CONTACT } from "@/lib/facts/contact";
import { Leadership } from "@/components/site/Leadership";

const CANONICAL = `${SITE_ORIGIN}/vi`;
const TITLE = "Lớp Yoga Trực Tuyến Với Giáo Viên | 1 Kèm 1 & Nhóm | Yog Jivan";
const DESC =
  "Tập yoga trực tiếp tại nhà cùng giáo viên Yog Jivan: yoga 1 kèm 1 online với giáo viên phù hợp và lớp online nhóm nhỏ. Yog Jivan cũng có hai cơ sở tập trực tiếp tại Hải Dương.";

export const Route = createFileRoute("/vi/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:url", content: CANONICAL },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: "vi_VN" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESC },
    ],
    links: [{ rel: "canonical", href: CANONICAL }, ...hreflangLinks(PAIR_HOME)],
  }),
  component: ViHome,
});

function ViHome() {
  return (
    <>
      <ViHero
        eyebrow="Yoga Ấn Độ chính thống"
        title="Lớp yoga trực tuyến với giáo viên"
        lead={`Tập yoga trực tiếp tại nhà cùng giáo viên Yog Jivan, dù bạn ở đâu. Chọn yoga 1 kèm 1 online với giáo viên được ghép phù hợp với trình độ, mục tiêu và ngôn ngữ của bạn, hoặc lớp online nhóm nhỏ do giáo viên Yog Jivan trực tiếp hướng dẫn. Yog Jivan cũng có hai cơ sở tại ${AREA_PHRASE_VI}.`}
        primary={{ href: "/vi/yoga-1-kem-1-online", label: "Tìm hiểu Yoga 1 Kèm 1" }}
        secondary={{ href: CONTACT.zalo, label: "Nhắn Zalo" }}
      />

      <ViSection heading="Các hình thức tập cùng Yog Jivan">
        <div className="grid gap-4 lg:grid-cols-3">
          <a
            href="/vi/yoga-1-kem-1-online"
            className="glass-luxe flex flex-col rounded-[1.5rem] border border-[color:var(--gold)]/40 p-6 transition-transform hover:-translate-y-1"
          >
            <span className="w-fit rounded-full border border-[color:var(--gold)]/40 px-3 py-1 text-[0.6rem] uppercase tracking-[0.2em] text-[color:var(--gold)]">
              Chương trình cao cấp
            </span>
            <h3 className="mt-4 font-display text-xl leading-tight">Yoga 1 kèm 1 online</h3>
            <p className="mt-3 text-sm leading-relaxed text-foreground/85">
              Buổi tập trực tiếp {ONLINE_CLASS.durationMinutes} phút, riêng cho bạn, cùng một giáo viên Yog Jivan được
              ghép phù hợp. Nhắn chúng tôi để hỏi về lịch tập, gói tập hoặc phương án theo nhu cầu.
            </p>
          </a>
          <a
            href="/vi/lop-yoga-online"
            className="glass-soft flex flex-col rounded-[1.5rem] border border-white/10 p-6 transition-transform hover:-translate-y-1"
          >
            <h3 className="font-display text-xl leading-tight">Lớp yoga online trực tiếp</h3>
            <p className="mt-3 text-sm leading-relaxed text-foreground/85">
              Lớp nhóm nhỏ tối đa {ONLINE_CLASS.maxGroupSize} học viên, {ONLINE_CLASS.durationMinutes} phút, hiện do
              Giáo viên Yog Jivan trực tiếp hướng dẫn nhóm này bằng tiếng Anh.
            </p>
          </a>
          <a
            href="/vi/yoga-hai-duong"
            className="glass-soft flex flex-col rounded-[1.5rem] border border-white/10 p-6 transition-transform hover:-translate-y-1"
          >
            <h3 className="font-display text-xl leading-tight">Lớp yoga tại studio Hải Dương</h3>
            <p className="mt-3 text-sm leading-relaxed text-foreground/85">
              Hai cơ sở phục vụ {AREA_PHRASE_VI}, do đội ngũ giáo viên Yog Jivan hướng dẫn trực tiếp trên sàn tập.
            </p>
          </a>
        </div>
      </ViSection>

      <ViSection heading="Tập cho hai người và gia đình (trang tiếng Anh)">
        <div className="grid gap-4 sm:grid-cols-2">
          <a href="/online-couples-yoga" hrefLang="en" className="glass-soft rounded-[1.5rem] border border-white/10 p-6">
            <h3 className="font-display text-xl leading-tight">Yoga online cho hai người</h3>
            <p className="mt-3 text-sm leading-relaxed">Một buổi riêng cho hai người lớn cùng một giáo viên. Trang chi tiết hiện bằng tiếng Anh.</p>
          </a>
          <a href="/online-family-yoga" hrefLang="en" className="glass-soft rounded-[1.5rem] border border-white/10 p-6">
            <h3 className="font-display text-xl leading-tight">Yoga online cho gia đình</h3>
            <p className="mt-3 text-sm leading-relaxed">Buổi riêng cho gia đình 3–4 người, gồm cả bố mẹ tập cùng con. Trang chi tiết hiện bằng tiếng Anh.</p>
          </a>
        </div>
      </ViSection>

      <ViSection heading="Yoga cho doanh nghiệp và trường học">
        <div className="grid gap-4 sm:grid-cols-2">
          <a href="/vi/yoga-doanh-nghiep" className="glass-soft rounded-[1.5rem] border border-white/10 p-6">
            <h3 className="font-display text-xl leading-tight">Yoga cho doanh nghiệp</h3>
            <p className="mt-3 text-sm leading-relaxed">Chọn buổi yoga trên ghế hoặc trên thảm cho nhân viên. Xem cách bố trí phòng và đăng ký buổi trải nghiệm.</p>
          </a>
          <a href="/vi/yoga-hoc-duong" className="glass-soft rounded-[1.5rem] border border-white/10 p-6">
            <h3 className="font-display text-xl leading-tight">Yoga học đường</h3>
            <p className="mt-3 text-sm leading-relaxed">Tìm hiểu buổi yoga đầu tiên cho học sinh, vai trò của giáo viên nhà trường và cách đăng ký cho lớp.</p>
          </a>
        </div>
        <p className="mt-4 text-sm leading-relaxed">
          Nhà trường sắp tổ chức buổi tập đầu tiên?{" "}
          <a href="/blog/chuan-bi-buoi-yoga-hoc-duong-dau-tien" className="font-semibold underline underline-offset-4">
            Xem hướng dẫn chuẩn bị phòng tập và phân công giáo viên
          </a>.
        </p>
      </ViSection>

      <ViTrustStrip />
      <Leadership locale="vi" />

      <ViSection heading="Người sáng lập và đội ngũ giáo viên">
        <p>
          Master Anil Choudhary có hơn 12 năm giảng dạy yoga theo truyền thống Ấn Độ cổ điển — Hatha, Ashtanga và
          pranayama — cho học viên từ trình độ mới bắt đầu đến nâng cao. Thầy giảng dạy và trao đổi bằng tiếng Anh,
          tiếng Hindi và tiếng Việt.
        </p>
        <p>
          Giáo viên Yog Jivan trực tiếp hướng dẫn các lớp online nhóm nhỏ. Các buổi tập tại studio và các buổi 1 kèm 1 do
          đội ngũ giáo viên Yog Jivan đảm nhiệm, với giáo viên được ghép phù hợp với bạn. Yoga là hình thức hỗ trợ sức
          khoẻ và tinh thần, không thay thế cho tư vấn hay điều trị y tế.
        </p>
      </ViSection>

      <ViSection heading="Cơ sở tại khu vực Hải Dương">
        <ViStudioCards />
      </ViSection>

      <ViEnquiryCTA
        heading="Bắt đầu bằng một cuộc trò chuyện"
        body="Hãy cho đội ngũ Yog Jivan biết bạn đang ở đâu trong hành trình tập luyện và bạn muốn tập tại studio hay online. Chúng tôi sẽ tư vấn hình thức phù hợp, lịch học và bước tiếp theo."
      />

      <ViPageNav current="/vi" />
    </>
  );
}
