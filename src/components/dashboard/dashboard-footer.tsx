import Image from "next/image";

export function DashboardFooter() {
  return <footer className="w-full pb-[calc(3.5rem+env(safe-area-inset-bottom))] lg:pb-0" aria-label="Ilustrasi penutup Aksara"><Image className="block h-auto w-full" src="/aksara-footer.svg" alt="Greenhouse dan kebun hidroponik Aksara" width={1500} height={500} sizes="100vw" unoptimized /></footer>;
}
