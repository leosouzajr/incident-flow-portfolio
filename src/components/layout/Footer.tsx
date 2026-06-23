"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Instagram, Linkedin, Info, RefreshCw } from "lucide-react";

const CHANGELOG: { version: string; date: string; changes: string[] }[] = [
  {
    version: "v1.0",
    date: "Março 2026",
    changes: [
      "Cadastro de turmas com código e ano de entrada (cálculo automático de série)",
      "Cadastro de disciplinas, ofertas, alunos e ocorrências",
      "Notas de avaliações com pesos e médias automáticas",
      "Nota atitudinal (participação, comportamento e ocorrências)",
      "Registro e acompanhamento de atividades com lista de entregas",
      "Importação de alunos via CSV",
      "Suporte a múltiplos professores e escolas",
      "Modo escuro",
      "PWA — instalável como aplicativo",
    ],
  },
];

function UpdatesModal({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <RefreshCw className="h-4 w-4" />
            Histórico de Atualizações
          </DialogTitle>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto space-y-4 pr-1">
          {CHANGELOG.map((entry) => (
            <div key={entry.version} className="rounded-lg border bg-card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <Badge variant="default" className="text-sm font-semibold">{entry.version}</Badge>
                <span className="text-xs text-muted-foreground">{entry.date}</span>
              </div>
              <ul className="space-y-1.5">
                {entry.changes.map((change, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    {change}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function Footer() {
  const [updatesOpen, setUpdatesOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);

  return (
    <>
      <footer className="border-t border-border bg-card px-4 py-4">
        <div className="flex flex-col items-center gap-2 text-xs text-muted-foreground">
          {/* Linha 1: versão + desenvolvedor + contato */}
          <div className="flex items-center gap-3">
            <span className="font-medium text-foreground">v1.0</span>
            <span>·</span>
            <span>Desenvolvido por <span className="font-medium text-foreground">Leonardo De Souza</span></span>
            <span>·</span>
            <span>Contato:</span>
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="hover:text-foreground transition-colors"
            >
              <Instagram className="h-4 w-4" />
            </a>
            <a
              href="https://linkedin.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn"
              className="hover:text-foreground transition-colors"
            >
              <Linkedin className="h-4 w-4" />
            </a>
          </div>

          {/* Linha 2: links Sobre e Atualizações */}
          <div className="flex items-center gap-4">
            <button
              onClick={() => setAboutOpen(true)}
              className="flex items-center gap-1 hover:text-foreground transition-colors"
            >
              <Info className="h-3.5 w-3.5" />
              Sobre
            </button>
            <span>·</span>
            <button
              onClick={() => setUpdatesOpen(true)}
              className="flex items-center gap-1 hover:text-foreground transition-colors"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Atualizações
            </button>
          </div>
        </div>
      </footer>

      <UpdatesModal open={updatesOpen} onOpenChange={setUpdatesOpen} />

      {/* Modal Sobre */}
      <Dialog open={aboutOpen} onOpenChange={setAboutOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Info className="h-4 w-4" />
              Sobre o EduSystem
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 text-sm text-muted-foreground">
            <p>
              Sistema de gestão escolar desenvolvido para facilitar o registro de ocorrências,
              notas, atividades e acompanhamento de turmas.
            </p>
            <p>
              Desenvolvido por <span className="font-medium text-foreground">Leonardo De Souza</span> com foco
              em simplicidade e eficiência para professores do ensino médio.
            </p>
            <p className="text-xs">Versão atual: <span className="font-medium text-foreground">EduSystem v1.0</span></p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
