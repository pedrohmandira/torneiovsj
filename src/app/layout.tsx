import type { Metadata, Viewport } from "next";
import { Archivo, Inter } from "next/font/google";
import "./globals.css";
const archivo = Archivo({ subsets: ["latin"], variable: "--font-archivo", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
export const metadata: Metadata = { title: "Torneio Vila São João", description: "Inscrições e times do torneio de futebol society da Vila São João.", manifest: "/manifest.webmanifest" };
export const viewport: Viewport = { themeColor: "#0D0D0D" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="pt-BR"><body className={`${archivo.variable} ${inter.variable}`}>{children}</body></html>; }
