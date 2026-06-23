"use client";

import { useState, type ReactNode, type FormEvent } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Lock, Fingerprint } from "lucide-react";
import { useWebAuthnAvailable, useWebAuthnAuthenticate } from "@/hooks/useWebAuthn";

interface PasswordGateProps {
  children: ReactNode;
  title?: string;
  description?: string;
}

export function PasswordGate({
  children,
  title = "Área restrita",
  description = "Digite sua senha para acessar esta área.",
}: PasswordGateProps) {
  const [unlocked, setUnlocked] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);

  const webAuthnAvailable = useWebAuthnAvailable();
  const { authenticate, loading: biometricLoading, error: biometricError } = useWebAuthnAuthenticate();

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!password) { setError("Digite a senha"); return; }
    setIsVerifying(true);
    setError("");
    try {
      const res = await fetch("/api/auth/verify-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const { valid } = await res.json() as { valid: boolean };
      if (!valid) { setError("Senha incorreta"); return; }
      setUnlocked(true);
    } catch {
      setError("Erro ao verificar senha");
    } finally {
      setIsVerifying(false);
    }
  };

  const handleBiometric = async () => {
    const result = await authenticate();
    if (result?.verified) setUnlocked(true);
  };

  if (unlocked) return <>{children}</>;

  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center space-y-2">
          <div className="flex justify-center">
            <div className="rounded-full bg-muted p-3">
              <Lock className="h-6 w-6 text-muted-foreground" />
            </div>
          </div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={(e) => { void handleSubmit(e); }} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="gate-password">Senha</Label>
              <Input
                id="gate-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Digite sua senha"
                autoFocus
                autoComplete="current-password"
              />
              {error && <p className="text-sm text-destructive">{error}</p>}
            </div>
            <Button type="submit" className="w-full" disabled={isVerifying || biometricLoading}>
              {isVerifying ? "Verificando..." : "Acessar"}
            </Button>
          </form>

          {webAuthnAvailable && (
            <>
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card px-2 text-muted-foreground">ou</span>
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
                {biometricLoading ? "Aguardando digital..." : "Acessar com digital"}
              </Button>
              {biometricError && (
                <p className="text-sm text-destructive text-center">{biometricError}</p>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
