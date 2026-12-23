import type { ComponentProps, ReactNode } from "react";
export { Button } from "./button";
import Link from "next/link";
import Image from "next/image";
import { SiteNav } from "./site-nav";

const buttonBase = "action-button";
const buttonTone = { primary: "action-primary", secondary: "action-secondary", danger: "action-danger" };
export function ActionLink({ href, children, variant = "primary", className = "" }: { href: string; children: ReactNode; variant?: keyof typeof buttonTone; className?: string }) { return <Link className={`${buttonBase} ${buttonTone[variant]} ${className}`} href={href}>{children}</Link>; }
export function Card({ children, className = "" }: { children: ReactNode; className?: string }) { return <div className={`card ${className}`}>{children}</div>; }
export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "live" | "gold" }) { return <span className={`inline-flex min-h-6 items-center rounded px-2 py-0.5 text-xs font-bold ${tone === "live" ? "bg-red text-white" : tone === "gold" ? "bg-gold text-ink" : "bg-blue text-white"}`}>{children}</span>; }
export function TableFrame({ children, label }: { children: ReactNode; label: string }) { return <div className="table-scroll" role="region" aria-label={label} tabIndex={0}>{children}</div>; }

export function SiteHeader({ admin = false }: { admin?: boolean }) {
  return <header className="site-header"><div className="wrap header-inner"><Link className="brand" href="/"><Image src="/marca/escudo.png" width={36} height={36} alt="" className="brand-crest" /><span className="brand-name">Vila São João<span className="brand-caption">27 de dezembro de 2026</span></span></Link>{admin && <span className="admin-badge">Admin</span>}</div><div className="tabs-shell"><div className="wrap"><SiteNav admin={admin} /></div></div></header>;
}
export function Notice({ children, type = "info" }: { children: ReactNode; type?: "info" | "error" | "success" }) { return <div className={`notice notice-${type}`} role={type === "error" ? "alert" : "status"}>{children}</div>; }
export function PageTitle({ title, children }: { eyebrow: string; title: string; children?: ReactNode }) { return <div className="page-title"><h1>{title}</h1>{children && <p className="page-description">{children}</p>}</div>; }
// ai-design-check-ignore-next-line use-shared-components -- This is the shared input component itself.
export function Input({ className = "", ...props }: ComponentProps<"input">) { return <input className={`field-input ${props.type === "radio" || props.type === "checkbox" ? "field-check" : ""} ${className}`} {...props} />; }
// ai-design-check-ignore-next-line use-shared-components -- This is the shared select component itself.
export function Select({ className = "", ...props }: ComponentProps<"select">) { return <select className={`field-input ${className}`} {...props} />; }
export function PlayerFields({ player }: { player?: { name: string; isGoalkeeper: boolean } }) {
  return <div className="fields"><label>Nome<Input name="name" type="text" autoComplete="name" required minLength={2} maxLength={120} defaultValue={player?.name} placeholder="Nome e sobrenome" /></label><div className="choices"><label><Input type="checkbox" name="isGoalkeeper" value="sim" defaultChecked={player?.isGoalkeeper ?? false} /> É goleiro</label></div></div>;
}
