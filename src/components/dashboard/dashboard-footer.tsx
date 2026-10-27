import Image from "next/image";

export function DashboardFooter() {
  return <footer className="pointer-events-none absolute inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] -z-10 w-full bg-transparent lg:relative lg:bottom-auto lg:z-auto" aria-label="Ilustrasi penutup Aksara"><div className="h-32 overflow-hidden min-[720px]:h-auto"><Image className="brightness-[var(--art-brightness)] saturate-[var(--art-saturation)] transition-[filter] duration-700 motion-reduce:transition-none block h-full w-full object-cover object-bottom min-[720px]:h-auto" src="/aksara-footer.svg" alt="Greenhouse dan kebun hidroponik Aksara" width={1500} height={500} sizes="100vw" unoptimized /></div></footer>;
}
