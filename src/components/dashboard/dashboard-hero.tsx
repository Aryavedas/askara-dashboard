import Image from "next/image";

export function DashboardHero() {
  return (
    <section className="relative mb-3 min-h-[178px] overflow-hidden rounded-[24px] border border-[#A9CC9D] min-[720px]:min-h-[210px]" aria-label="Ilustrasi greenhouse hidroponik">
      <Image className="object-cover object-[30%_center] min-[720px]:object-left" src="/greenhouse-hero-wide.svg" alt="Greenhouse hidroponik Aksara" fill priority unoptimized sizes="(min-width: 1024px) 1080px, 100vw" />
    </section>
  );
}
