"use client";

import { useState, useEffect } from "react";
import {
  browserSupportsWebAuthn,
  startRegistration,
  startAuthentication,
} from "@simplewebauthn/browser";
import type {
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/types";

export function useWebAuthnAvailable() {
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    setAvailable(browserSupportsWebAuthn());
  }, []);
  return available;
}

export function useWebAuthnRegister() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const register = async (): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      const optRes = await fetch("/api/webauthn/register/options", { method: "POST" });
      if (!optRes.ok) throw new Error("Erro ao obter opções de registro");
      const options = (await optRes.json()) as PublicKeyCredentialCreationOptionsJSON;

      const attResp = await startRegistration(options);

      const verRes = await fetch("/api/webauthn/register/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(attResp),
      });
      const verData = (await verRes.json()) as { verified?: boolean; error?: string };

      if (!verRes.ok || !verData.verified)
        throw new Error(verData.error ?? "Falha no cadastro da digital");

      return true;
    } catch (e: unknown) {
      if (e instanceof Error && e.name === "NotAllowedError") {
        setError("Operação cancelada");
      } else {
        setError(e instanceof Error ? e.message : "Erro desconhecido");
      }
      return false;
    } finally {
      setLoading(false);
    }
  };

  return { register, loading, error };
}

export function useWebAuthnAuthenticate() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const authenticate = async (
    email?: string
  ): Promise<{ verified: true; token: string } | null> => {
    setLoading(true);
    setError(null);
    try {
      const optRes = await fetch("/api/webauthn/authenticate/options", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!optRes.ok) throw new Error("Erro ao iniciar autenticação biométrica");
      const options = (await optRes.json()) as PublicKeyCredentialRequestOptionsJSON;

      const authResp = await startAuthentication(options);

      const verRes = await fetch("/api/webauthn/authenticate/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(authResp),
      });
      const verData = (await verRes.json()) as { verified?: boolean; token?: string; error?: string };

      if (!verRes.ok || !verData.verified)
        throw new Error(verData.error ?? "Falha na autenticação biométrica");

      return { verified: true, token: verData.token! };
    } catch (e: unknown) {
      if (e instanceof Error && e.name === "NotAllowedError") {
        setError("Operação cancelada");
      } else {
        setError(e instanceof Error ? e.message : "Erro desconhecido");
      }
      return null;
    } finally {
      setLoading(false);
    }
  };

  return { authenticate, loading, error, setError };
}
