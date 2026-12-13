import Image from "next/image";
import { SiteHeader } from "@/components/ui";

export const dynamic = "force-static";

export default function Home() {
  return <>
    <SiteHeader />
    <main className="wrap grid min-h-[calc(100dvh-5.5rem)] place-items-center">
      <h1 className="sr-only">Vila São João Futebol Clube</h1>
      <div className="w-72 rounded-full border border-line bg-white p-2 sm:w-96 md:w-112">
        <Image
          src="/marca/escudo.png"
          alt="Escudo do Vila São João Futebol Clube"
          width={512}
          height={512}
          priority
          className="h-auto w-full rounded-full"
        />
      </div>
    </main>
  </>;
}
