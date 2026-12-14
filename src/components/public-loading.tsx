import Link from "next/link";
import { PageTitle, SiteHeader } from "@/components/ui";

export function PublicLoading({ eyebrow, title, description, detail = false }: {
  eyebrow: string;
  title: string;
  description?: string;
  detail?: boolean;
}) {
  return <><SiteHeader /><div className="wrap loading-main">
    {detail && <Link href="/jogos">← Todos os jogos</Link>}
    <PageTitle eyebrow={eyebrow} title={title}>{description}</PageTitle>
    <div className="loading-panel" role="status" aria-live="polite">Carregando informações do torneio…</div>
  </div></>;
}
