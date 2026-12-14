"use client";

import { useEffect, useRef, type ComponentProps } from "react";
import { useFormStatus } from "react-dom";

const base = "inline-flex min-h-11 items-center justify-center rounded-lg border-2 px-5 py-3 text-center text-base font-bold no-underline transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50";
const tone = { primary: "border-gold bg-gold text-ink hover:bg-amber hover:border-amber", secondary: "border-line bg-raised text-white hover:border-eagle", danger: "border-red bg-transparent text-white hover:bg-red" };
const submittingForms = new WeakSet<HTMLFormElement>();
function progressLabel(label: string) {
  if (/^Sair/.test(label)) return "Saindo…";
  if (/^Entrar/.test(label)) return "Entrando…";
  if (/^Gerar/.test(label)) return "Gerando…";
  if (/^Sortear/.test(label)) return "Sorteando…";
  if (/^Confirmar/.test(label)) return "Confirmando…";
  if (/^Remover/.test(label)) return "Removendo…";
  if (/^Desfazer/.test(label)) return "Desfazendo…";
  if (/^Apagar/.test(label)) return "Apagando…";
  if (/^Iniciar/.test(label)) return "Iniciando…";
  if (/^Encerrar/.test(label)) return "Encerrando…";
  if (/^Adicionar/.test(label)) return "Adicionando…";
  if (/^[↑↓]/.test(label)) return "Movendo…";
  return "Salvando…";
}

export function Button({ className = "", pendingLabel, children, disabled, type, onClick, ...props }: ComponentProps<"button"> & { pendingLabel?: string }) {
  const { pending } = useFormStatus();
  const workingLabel = pendingLabel ?? progressLabel(typeof children === "string" ? children : "");
  const formRef = useRef<HTMLFormElement | null>(null);
  useEffect(() => {
    if (!pending && formRef.current) submittingForms.delete(formRef.current);
  }, [pending]);
  const submitting = pending && type !== "button" && type !== "reset";
  const variant = className.includes("button-danger") ? "danger" : className.includes("button-secondary") ? "secondary" : "primary";
  return <button
    className={`${base} ${tone[variant]} ${className.includes("button-full") ? "w-full" : ""} ${className.includes("goal-button") ? "min-h-32 flex-col gap-1 px-2 font-display text-xl sm:text-2xl" : ""} ${className.includes("scorer-button") ? "min-h-17" : ""} relative`}
    type={type} disabled={disabled || submitting} aria-busy={submitting || undefined}
    onClick={event => {
      const form = event.currentTarget.form;
      if (type !== "button" && type !== "reset" && form?.checkValidity()) {
        if (submittingForms.has(form)) { event.preventDefault(); return; }
        submittingForms.add(form);
        formRef.current = form;
      }
      onClick?.(event);
    }}
    {...props} aria-label={submitting ? workingLabel : props["aria-label"]}
  >
    <span className={submitting ? "contents invisible" : "contents"}>{children}</span>
    {submitting && <span className="absolute inset-0 flex items-center justify-center px-2" aria-live="polite">{workingLabel}</span>}
  </button>;
}
