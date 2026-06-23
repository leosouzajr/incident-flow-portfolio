"use client";

import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Footer } from "@/components/layout/Footer";

export default function RecuperarSenhaPage() {
  return (
    <div className="min-h-screen flex flex-col bg-muted">
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-6 w-full max-w-md">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="EduSystem" width={80} height={60} className="h-20 w-auto" />
          <Card className="w-full">
            <CardHeader>
              <CardTitle className="text-2xl text-center">Recuperar Senha</CardTitle>
              <CardDescription className="text-center">
                Em breve você poderá recuperar sua senha por aqui.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-4">
              <p className="text-sm text-muted-foreground text-center">
                Esta funcionalidade está sendo desenvolvida. Entre em contato com o administrador do sistema para redefinir sua senha.
              </p>
              <Link
                href="/login"
                className="text-sm text-primary underline-offset-4 hover:underline"
              >
                Voltar para o login
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
      <Footer />
    </div>
  );
}
