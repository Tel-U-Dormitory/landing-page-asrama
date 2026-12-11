import { ContentPage } from "@/components/public-content/ui";

export const metadata = { title: "Halaman tidak ditemukan" };

export default function NotFound() {
  return (
    <ContentPage title="Halaman tidak ditemukan" back={{ href: "/", label: "Kembali ke beranda" }}>
      <p>Konten ini tidak tersedia untuk publik.</p>
    </ContentPage>
  );
}
