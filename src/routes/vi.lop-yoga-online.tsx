import { createFileRoute } from "@tanstack/react-router";
import { ViHero, ViSection, ViEnquiryCTA, ViPageNav } from "@/components/site/vi/ViParts";
import { hreflangLinks, PAIR_ONLINE_GROUP, SITE_ORIGIN } from "@/lib/locale-routes";
import { ONLINE_CLASS } from "@/lib/facts/online-class";
import { GroupPlans } from "@/components/site/GroupPlans";
import { PRIVATE_ONLINE_PRICING_SUMMARY_VI } from "@/lib/facts/pricing";
import { SAFETY_NOTE_VI } from "@/lib/facts/vi-copy";
import { CONTACT } from "@/lib/facts/contact";

const CANONICAL = `${SITE_ORIGIN}/vi/lop-yoga-online`;
const TITLE = "Lớp Yoga Online Trực Tiếp | Yog Jivan";
const DESC =
  "Lớp yoga online trực tiếp nhóm nhỏ cùng giáo viên Yog Jivan: buổi tập trực tuyến có giáo viên quan sát và hướng dẫn bằng tiếng Anh.";

export const Route = createFileRoute("/vi/lop-yoga-online")({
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
    ],
    links: [{ rel: "canonical", href: CANONICAL }, ...hreflangLinks(PAIR_ONLINE_GROUP)],
  }),
  component: ViOnlineGroup,
});

function ViOnlineGroup() {
  return (
    <>
      <ViHero
        eyebrow="Lớp online trực tiếp"
        title="Lớp Yoga Online Trực Tiếp Nhóm Nhỏ"
        lead={`Buổi tập trực tuyến ${ONLINE_CLASS.durationMinutes} phút, tối đa ${ONLINE_CLASS.maxGroupSize} học viên, hiện do giáo viên Yog Jivan trực tiếp hướng dẫn. Đây là lớp trực tiếp qua video — giáo viên nhìn thấy bạn tập và hướng dẫn bằng lời trong buổi học, không phải video quay sẵn.`}
        primary={{ href: "#hoc-phi", label: "Xem học phí" }}
        secondary={{ href: CONTACT.zalo, label: "Nhắn Zalo" }}
      />

      <ViSection heading="Có nên tập yoga online theo nhóm nếu bạn mới bắt đầu?">
        <p>
          Bạn có thể thử một buổi trước khi chọn gói. Hãy chọn giờ bạn có thể duy trì sau giờ làm,
          kiểm tra xem giáo viên có nhìn rõ cả người bạn khi đứng và ngồi không, rồi thử làm theo
          hướng dẫn bằng tiếng Anh. Nếu bạn muốn học bằng tiếng Việt hoặc làm việc theo ca,
          hãy <a className="underline" href="/vi/yoga-1-kem-1-online">xem lớp yoga 1 kèm 1</a> và
          hỏi trước về lịch của giáo viên.
        </p>
      </ViSection>

      <ViSection heading="Lớp học diễn ra như thế nào">
        <p>
          Bạn tham gia bằng liên kết video vào giờ lớp học. Giáo viên hướng dẫn trình tự bài tập, quan sát và nhắc
          chỉnh tư thế bằng lời, đồng thời đưa ra phương án thay thế cho những tư thế bạn chưa phù hợp. Lớp được dạy
          bằng tiếng Anh.
        </p>
        <p>
          Bạn chỉ cần một tấm thảm, khoảng trống bằng chiều dài cơ thể và thiết bị có camera đặt sao cho giáo viên nhìn
          được toàn thân. Bật camera giúp giáo viên quan sát và đưa hướng dẫn bằng lời trong buổi tập; nếu bạn không thể bật, hãy trao
          đổi trước với đội ngũ Yog Jivan.
        </p>
        <p>{SAFETY_NOTE_VI}</p>
      </ViSection>

      <ViSection heading="Tìm giờ học theo múi giờ của bạn">
        <p>
          Hà Nội, Đà Nẵng và TP.HCM cùng múi giờ. Ví dụ, trong lịch tháng 1/2027, gói 8 buổi
          học hai buổi mỗi tuần trong 4 tuần. Bạn có thể chọn 7 giờ sáng thứ Ba và thứ Sáu
          hoặc 18 giờ 30 thứ Hai và thứ Năm. Lớp nhóm dạy bằng tiếng Anh.
        </p>
        <p>
          Xem ngày học cụ thể trên lịch tiếng Anh tại{" "}
          <a href="/online-yoga-classes?city=Hanoi&batch=A&plan=essential8#schedule" className="underline">Hà Nội buổi sáng</a>,{" "}
          <a href="/online-yoga-classes?city=Da+Nang&batch=C&plan=essential8#schedule" className="underline">Đà Nẵng buổi tối</a> hoặc{" "}
          <a href="/online-yoga-classes?city=Ho+Chi+Minh+City&batch=C&plan=essential8#schedule" className="underline">TP.HCM buổi tối</a>.
          Nếu nhóm đã kết thúc, hãy đề xuất giờ học mới. Yog Jivan sẽ xác nhận trước khi bạn tham gia.
          Muốn tập trực tiếp tại phòng tập? Xem <a className="underline" href="/vi/yoga-hai-duong">lớp yoga ở Hải Dương</a>.
        </p>
      </ViSection>

      <ViSection id="hoc-phi" heading="Học phí gói online">
        <p className="text-sm text-muted-foreground">Chọn gói để xem lịch học và nội dung từng tuần bằng tiếng Anh.</p>
        <GroupPlans vi />
        <p className="text-xs text-foreground/65">
          <a className="underline" href="/online-yoga-classes#pricing">Chọn giờ học theo thành phố (tiếng Anh)</a>. Học viên mới có thể đăng ký một buổi học thử nhóm miễn phí trong một ngày (60 phút). Lớp này dạy bằng tiếng Anh. Bạn chủ động gia hạn, không tự động trừ tiền. Nếu lỡ buổi học, bạn có thể đề nghị học bù trong cùng chu kỳ 4 tuần khi lớp phù hợp còn chỗ và được xác nhận. Học phí nhóm niêm yết bằng USD cho mỗi học viên. {PRIVATE_ONLINE_PRICING_SUMMARY_VI}{" "}
          <a href="/vi/yoga-1-kem-1-online" className="text-[color:var(--gold)] underline underline-offset-4">
            Xem học phí yoga 1 kèm 1 online
          </a>
          .
        </p>
      </ViSection>

      <ViSection heading="Bạn muốn được hướng dẫn riêng?">
        <p>
          Nếu bạn cần lịch tập linh hoạt hơn, muốn được điều chỉnh kỹ từng tư thế hoặc có giới hạn vận động cần lưu ý,
          hãy tham khảo{" "}
          <a href="/vi/yoga-1-kem-1-online" className="text-[color:var(--gold)] underline underline-offset-4">
            chương trình yoga 1 kèm 1 online
          </a>
          . Bạn cũng có thể tập trực tiếp tại{" "}
          <a href="/vi/yoga-hai-duong" className="text-[color:var(--gold)] underline underline-offset-4">
            hai cơ sở của Yog Jivan tại khu vực Hải Dương
          </a>
          .
        </p>
      </ViSection>

      <ViEnquiryCTA
        heading="Đăng ký lớp online trực tiếp"
        body="Nhắn Zalo cho đội ngũ Yog Jivan để biết khung giờ lớp hiện tại, cách tham gia và gói phù hợp với bạn."
      />

      <ViPageNav current="/vi/lop-yoga-online" />
    </>
  );
}
