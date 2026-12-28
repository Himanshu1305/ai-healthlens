import { NativeHome } from "@/components/home/native/NativeHome";
import { homeMetadata } from "@/lib/i18n/home-seo";

export const metadata = homeMetadata("pt");

export default function Page() {
  return <NativeHome lang="pt" />;
}
