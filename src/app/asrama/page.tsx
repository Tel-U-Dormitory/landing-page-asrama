import Link from "next/link";
import { ContentPage, ListFeedback } from "@/components/public-content/ui";
import { BuildingExplorer } from "@/components/site/building-explorer";
import { AerialStory, CloseUps } from "@/components/site/cinematic-sections";
import { HomeSection } from "@/components/site/home-section";
import { InfoGrid } from "@/components/site/info-grid";
import styles from "@/components/site/site.module.css";
import { toInfoItems } from "@/features/public-content/phase6-contracts";
import { buildings, loadPhotoTour, pages } from "@/features/public-content/source.server";
import { seniorResidents } from "@/features/senior-residents/source.server";
import { pickPhoto } from "@/features/site-content/photo-helpers";
import { safeLoad } from "@/features/site-content/safe-load";

export const metadata = { title: "Kehidupan Asrama" };

export const dynamic = "force-dynamic";

export default async function DormitoryPage() {
  const [buildingResult, residentResult, pageResult, tour] = await Promise.all([
    safeLoad(() => buildings.list()),
    safeLoad(() => seniorResidents.list()),
    safeLoad(async () => {
      const page = await pages.get("asrama");
      return page && page.slug === "asrama" ? page.sections : [];
    }),
    loadPhotoTour(),
  ]);

  const profileSlugs = [...new Set(residentResult.items.map((resident) => resident.buildingSlug))];
  const dormLifeSection = pageResult.items.find((s) => s.key === "dorm-life");
  const srOrgSection = pageResult.items.find((s) => s.key === "sr-organization");

  return (
    <ContentPage title="Kehidupan asrama" cover="dormitory" coverPhoto={pickPhoto(tour.aerial, 0)} intro={tour.aerial.length > 0
      ? "Lihat kawasan asrama dari udara, susuri jalur di antara gedung, atau langsung pilih gedung yang ingin kamu kenali."
      : "Kenali kehidupan bersama di asrama dan pilih gedung yang ingin kamu kenali."} afterContent={
      <>
        <AerialStory aerial={tour.aerial} />
        <CloseUps closeUps={tour.closeUps} />
        <div className={styles.container}>
          <BuildingExplorer
            buildings={buildingResult.items}
            profileSlugs={profileSlugs}
            failed={buildingResult.failed}
          />
        </div>
      </>
    }>
      <div className={styles.exploreLinks}>
        {tour.aerial.length > 0 && <Link href="#tur-foto" className={styles.sectionLink}>Mulai tur foto</Link>}
        <Link href="#gedung" className={styles.sectionLink}>Pilih gedung</Link>
      </div>
      <HomeSection id="hunian" title="Hunian dan kehidupan bersama" contained={false}>
        {dormLifeSection ? (
          <>
            {dormLifeSection.intro && <p className={styles.intro}>{dormLifeSection.intro}</p>}
            <InfoGrid items={toInfoItems(dormLifeSection)} />
          </>
        ) : (
          <ListFeedback message={pageResult.failed ? "Konten belum dapat dimuat saat ini." : "Informasi kehidupan asrama belum diterbitkan."} />
        )}
      </HomeSection>
      <HomeSection id="organisasi" title="Organisasi Senior Resident" href="/senior-resident" linkLabel="Kenali Senior Resident" contained={false}>
        {srOrgSection ? (
          <>
            {srOrgSection.intro && <p className={styles.intro}>{srOrgSection.intro}</p>}
            <InfoGrid items={toInfoItems(srOrgSection)} />
          </>
        ) : (
          <ListFeedback message={pageResult.failed ? "Konten belum dapat dimuat saat ini." : "Informasi organisasi Senior Resident belum diterbitkan."} />
        )}
      </HomeSection>
    </ContentPage>
  );
}
