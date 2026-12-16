import { CONTACT } from "@/lib/facts/contact";
import { waHref, type WaIntent } from "@/lib/wa";

export function RepeatEnquiry({
  intent, vi = false, id, zalo = false,
}: { intent: WaIntent; zalo?: boolean; vi?: boolean; id?: string }) {
  return (
    <div id={id} className="glass-luxe rounded-[1.5rem] p-6 text-center sm:p-9" role="status">
      <h2 id={id ? `${id}-heading` : undefined} className="font-display text-2xl">
        {vi ? "Không tạo thêm yêu cầu mới." : "No new request was added."}
      </h2>
      <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
        {vi
          ? "Mỗi dịch vụ nhận một yêu cầu trong 24 giờ. Nếu muốn đổi giờ hoặc bổ sung thông tin, hãy nhắn cho chúng tôi. Lịch học cần được xác nhận."
          : "We take one request per service every 24 hours. To change a time or add details, message us directly. A class still needs confirmation."}
      </p>
      <a className="btn-gold mt-6" href={zalo ? CONTACT.zalo : waHref(intent)} data-cta-location="repeat_enquiry">
        {zalo ? "Nhắn qua Zalo" : vi ? "Nhắn qua WhatsApp" : "Update your request on WhatsApp"}
      </a>
    </div>
  );
}
