import type { ComponentProps, ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { SiteNav } from "./site-nav";

const buttonBase = "inline-flex min-h-11 items-center justify-center rounded-lg border-2 px-5 py-3 text-center text-base font-bold no-underline transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50";
const buttonTone = { primary: "border-gold bg-gold text-ink hover:bg-amber hover:border-amber", secondary: "border-line bg-raised text-white hover:border-eagle", danger: "border-red bg-transparent text-white hover:bg-red" };
export function ActionLink({ href, children, variant = "primary", className = "" }: { href: string; children: ReactNode; variant?: keyof typeof buttonTone; className?: string }) { return <Link className={`${buttonBase} ${buttonTone[variant]} ${className}`} href={href}>{children}</Link>; }
export function Card({ children, className = "" }: { children: ReactNode; className?: string }) { return <div className={`rounded-xl border border-line bg-raised p-5 ${className}`}>{children}</div>; }
export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "live" | "gold" }) { return <span className={`inline-flex min-h-6 items-center rounded px-2 py-0.5 text-xs font-bold ${tone === "live" ? "bg-red text-white" : tone === "gold" ? "bg-gold text-ink" : "bg-blue text-white"}`}>{children}</span>; }
export function TableFrame({ children, label }: { children: ReactNode; label: string }) { return <div className="table-scroll" role="region" aria-label={label} tabIndex={0}>{children}</div>; }

export function SiteHeader({ admin = false }: { admin?: boolean }) {
  return <header className="border-b border-line bg-ink"><div className="wrap flex min-h-22 items-center justify-between gap-3 py-4"><Link className="flex min-w-0 items-center gap-3 no-underline" href="/"><Image src="/marca/escudo.png" width={56} height={56} alt="" className="size-14 shrink-0 rounded-full bg-white object-contain" /><span className="font-display text-xl font-black leading-tight">Vila São João <span className="block font-sans text-xs font-medium text-eagle">Torneio de futebol society</span></span></Link><SiteNav admin={admin} /></div></header>;
}
export function Notice({ children, type = "info" }: { children: ReactNode; type?: "info" | "error" | "success" }) { return <div className={`my-4 rounded-lg border px-4 py-4 text-sm leading-relaxed ${type === "error" ? "border-red bg-red/10 text-white" : type === "success" ? "border-gold bg-gold/10 text-white" : "border-blue bg-blue/10 text-white"}`} role={type === "error" ? "alert" : "status"}>{children}</div>; }
export function PageTitle({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) { return <div className="mb-8"><p className="mb-2 text-sm font-bold text-gold">{eyebrow}</p><h1 className="mb-4">{title}</h1>{children && <p className="max-w-2xl text-lg leading-relaxed text-eagle">{children}</p>}</div>; }
// ai-design-check-ignore-next-line use-shared-components -- This is the shared input component itself.
export function Input({ className = "", ...props }: ComponentProps<"input">) { return <input className={`min-h-13 rounded-lg border border-line bg-ink px-3 py-2 text-base text-white placeholder:text-eagle focus:border-gold ${props.type === "radio" || props.type === "checkbox" ? "min-h-0 p-0" : "w-full"} ${className}`} {...props} />; }
// ai-design-check-ignore-next-line use-shared-components -- This is the shared select component itself.
export function Select({ className = "", ...props }: ComponentProps<"select">) { return <select className={`min-h-13 w-full rounded-lg border border-line bg-ink px-3 py-2 text-base text-white ${className}`} {...props} />; }
// ai-design-check-ignore-next-line use-shared-components -- This is the shared button component itself.
export function Button({ className = "", ...props }: ComponentProps<"button">) { const variant = className.includes("button-danger") ? "danger" : className.includes("button-secondary") ? "secondary" : "primary"; return <button className={`${buttonBase} ${buttonTone[variant]} ${className.includes("button-full") ? "w-full" : ""} ${className.includes("goal-button") ? "min-h-32 flex-col gap-1 px-2 font-display text-xl sm:text-2xl" : ""} ${className.includes("scorer-button") ? "min-h-17" : ""}`} {...props} />; }
export function PlayerFields({ player }: { player?: { name: string; isGoalkeeper: boolean } }) {
  return <div className="fields"><label>Nome<Input name="name" type="text" autoComplete="name" required minLength={2} maxLength={120} defaultValue={player?.name} placeholder="Nome e sobrenome" /></label><div className="choices"><label><Input type="checkbox" name="isGoalkeeper" value="sim" defaultChecked={player?.isGoalkeeper ?? false} /> É goleiro</label></div></div>;
}
