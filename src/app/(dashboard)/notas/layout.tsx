import { PasswordGate } from "@/components/common/PasswordGate";
import type { ReactNode } from "react";

export default function NotasLayout({ children }: { children: ReactNode }) {
  return (
    <PasswordGate
      title="Acesso às Notas"
      description="Digite sua senha para acessar as notas e médias dos alunos."
    >
      {children}
    </PasswordGate>
  );
}
