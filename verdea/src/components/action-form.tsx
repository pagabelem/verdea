"use client";

import { useActionState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/lib/errors";

type Props = {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  /** Uniquement des éléments JSX : une fonction ne peut pas être passée depuis un composant serveur. */
  children: ReactNode;
  className?: string;
};

/** Formulaire branché sur une Server Action, avec message de succès / d'erreur. */
export function ActionForm({ action, children, className }: Props) {
  const [state, formAction] = useActionState(action, null);
  return (
    <form action={formAction} className={className}>
      {children}
      {state?.error && <p className="msg-error mt-3" role="alert">{state.error}</p>}
      {state?.ok && <p className="msg-ok mt-3" role="status">{state.ok}</p>}
    </form>
  );
}

export function SubmitButton({ children, className = "btn-primary", pendingText = "Veuillez patienter…" }: { children: ReactNode; className?: string; pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? pendingText : children}
    </button>
  );
}
