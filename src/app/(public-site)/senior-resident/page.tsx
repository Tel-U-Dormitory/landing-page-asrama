import { ContentPage, ListFeedback } from "@/components/public-content/ui";
import { BuildingSelect } from "@/components/site/building-select";
import { CategoryTabs } from "@/components/site/category-tabs";
import { InfoGrid } from "@/components/site/info-grid";
import styles from "@/components/site/site.module.css";
import { toInfoItems } from "@/features/public-content/phase6-contracts";
import { loadPhotoTour, pages } from "@/features/public-content/source.server";
import { ResidentCard } from "@/features/senior-residents/resident-card";
import { buildingsWithProfiles, sortByRole } from "@/features/senior-residents/roles";
import { seniorResidents } from "@/features/senior-residents/source.server";
import { pickPhoto } from "@/features/site-content/photo-helpers";
import { safeLoad } from "@/features/site-content/safe-load";

export const metadata = {
  title: "Senior Resident",
  description: "Peran, tanggung jawab, dan profil Senior Resident Telkom University Dormitory per gedung.",
};
export const dynamic = "force-dynamic";

export default async function SeniorResidentPage({
  searchParams,
}: {
  searchParams: Promise<{ gedung?: string | string[] }>;
}) {
  const { gedung } = await searchParams;
  const requestedSlug = typeof gedung === "string" ? gedung : undefined;

  const [buildingsResult, pageResult, tour] = await Promise.all([
    safeLoad(() => seniorResidents.buildings()),
    safeLoad(async () => {
      const page = await pages.get("senior-resident");
      return page && page.slug === "senior-resident" ? page.sections : [];
    }),
    loadPhotoTour(),
  ]);

  const buildings = buildingsResult.items;
  const selected = buildings.find((building) => building.slug === requestedSlug);
  const residentsResult = await safeLoad(() => seniorResidents.list());
  const residents = sortByRole(residentsResult.items);
  const offered = residentsResult.failed ? buildings : buildingsWithProfiles(buildings, residents, selected?.slug);
  const tabs = [
    { href: "/senior-resident#profil", label: "Semua gedung", active: !selected },
    ...offered.map((building) => ({
      href: `/senior-resident?gedung=${encodeURIComponent(building.slug)}#profil`,
      label: building.name,
      active: building.slug === selected?.slug,
    })),
  ];
  const srRolesSection = pageResult.items.find((s) => s.key === "sr-roles");

  const groups = (selected ? [selected] : buildings)
    .map((building) => ({ building, items: residents.filter((resident) => resident.buildingSlug === building.slug) }))
    .filter((group) => group.items.length > 0);

  return (
    <ContentPage title="Senior Resident" cover="residents" coverPhoto={pickPhoto(tour.closeUps, 2)} intro="Kenali peran Senior Resident dan temukan profil mereka berdasarkan gedung." shareable>
      <section aria-labelledby="peran">
        <div className={styles.sectionHead}>
          <h2 id="peran">Peran dan tanggung jawab</h2>
        </div>
        {srRolesSection ? (
          <>
            {srRolesSection.intro && <p className={styles.intro}>{srRolesSection.intro}</p>}
            <InfoGrid items={toInfoItems(srRolesSection)} />
          </>
        ) : (
          <ListFeedback message={pageResult.failed ? "Konten belum dapat dimuat saat ini." : "Informasi peran Senior Resident belum diterbitkan."} />
        )}
      </section>

      <section id="profil" className={styles.stack} aria-labelledby="profil-judul">
        <div className={styles.sectionHead}>
          <h2 id="profil-judul">Profil per gedung</h2>
        </div>
        {offered.length > 0 && (
          <>
            <BuildingSelect items={tabs} />
            <div className={styles.buildingTabs}>
              <CategoryTabs label="Pilih gedung" items={tabs} />
            </div>
          </>
        )}

        {groups.length ? (
          groups.map(({ building, items }) => (
            <section key={building.slug} className={styles.group} aria-labelledby={`gedung-${building.slug}`}>
              <h2 id={`gedung-${building.slug}`}>{building.name}</h2>
              <ul className={styles.srGrid}>
                {items.map((resident) => <li key={resident.slug}><ResidentCard resident={resident} /></li>)}
              </ul>
            </section>
          ))
        ) : (
          <ListFeedback
            message={
              buildingsResult.failed || residentsResult.failed
                ? "Profil Senior Resident belum dapat dimuat saat ini."
                : "Belum ada profil Senior Resident yang dipublikasikan."
            }
          />
        )}
      </section>
    </ContentPage>
  );
}
