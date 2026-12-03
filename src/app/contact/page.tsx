import WayKostFooter from "@/components/WayKostFooter";
import WayKostHeader from "@/components/WayKostHeader";
import ContactSection from "@/components/ContactSection";

export const dynamic = "force-dynamic";

export default function ContactPage() {
  return <main className="wk-page"><WayKostHeader/><ContactSection/><WayKostFooter/></main>;
}
