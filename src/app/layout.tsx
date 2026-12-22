import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import "./globals.css";
const display = Barlow_Condensed({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-display-face", display: "swap" });
const body = Barlow({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-body-face", display: "swap" });
export const metadata: Metadata = { title: "Torneio Vila São João", description: "Jogadores e times do torneio de futebol society da Vila São João.", manifest: "/manifest.webmanifest" };
export const viewport: Viewport = { themeColor: "#0D0D0D" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="pt-BR"><body className={`${display.variable} ${body.variable}`}>{children}<footer className="site-footer"><div className="wrap footer-inner"><Link href="/" aria-label="Início"><Image src="/marca/escudo.png" width={48} height={48} alt="" /></Link><p>VILA SÃO JOÃO FUTEBOL CLUBE <small>Torneio de Futebol Society · 27/12/2026</small></p></div></footer></body></html>; }
