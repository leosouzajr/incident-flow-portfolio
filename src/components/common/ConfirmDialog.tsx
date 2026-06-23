"use client";

import { useState } from "react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Fingerprint } from "lucide-react";
import { useWebAuthnAvailable, useWebAuthnAuthenticate } from "@/hooks/useWebAuthn";

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  title: string;
  description: string;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
  title,
  description,
}: ConfirmDialogProps) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);

  const webAuthnAvailable = useWebAuthnAvailable();
  const { authenticate, loading: biometricLoading, error: biometricError, setError: setBiometricError } = useWebAuthnAuthenticate();

  const handleOpenChange = (v: boolean) => {
    if (!v) {
      setPassword("");
      setError("");
      setBiometricError(null);
    }
    onOpenChange(v);
  };

  const handleConfirm = async () => {
    if (!password) {
      setError("Digite a senha para confirmar");
      return;
    }
    setIsVerifying(true);
    setError("");
    try {
      const res = await fetch("/api/auth/verify-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const { valid } = await res.json() as { valid: boolean };
      if (!valid) {
        setError("Senha incorreta");
        return;
      }
      setPassword("");
      onConfirm();
    } catch {
      setError("Erro ao verificar senha");
    } finally {
      setIsVerifying(false);
    }
  };

  const handleBiometric = async () => {
    const result = await authenticate();
    if (result?.verified) onConfirm();
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="confirm-password">Confirme sua senha</Label>
            <Input
              id="confirm-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") void handleConfirm(); }}
              placeholder="Digite sua senha"
              autoComplete="current-password"
            />
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>

          {webAuthnAvailable && (
            <>
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">ou</span>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                className="w-full gap-2"
                onClick={() => void handleBiometric()}
                disabled={biometricLoading || isVerifying}
              >
                <Fingerprint className="h-4 w-4" />
                {biometricLoading ? "Aguardando digital..." : "Confirmar com digital"}
              </Button>
              {biometricError && (
                <p className="text-sm text-destructive text-center">{biometricError}</p>
              )}
            </>
          )}
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isVerifying || biometricLoading}>Cancelar</AlertDialogCancel>
          <Button
            variant="destructive"
            onClick={() => void handleConfirm()}
            disabled={isVerifying || biometricLoading}
          >
            {isVerifying ? "Verificando..." : "Confirmar"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
