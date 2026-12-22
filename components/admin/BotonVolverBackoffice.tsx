"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export default function BotonVolverBackoffice() {
  const [esAdmin, setEsAdmin] = useState(false);
  const [panelAbierto, setPanelAbierto] = useState(false);
  const [galeriaAbierta, setGaleriaAbierta] = useState(false);

  useEffect(() => {
    let activo = true;

    if (window.sessionStorage.getItem("admin_angostura_ok") === "1") {
      setEsAdmin(true);
    }

    fetch("/api/auth/me")
      .then((res) => {
        if (!activo) return;
        if (res.ok) {
          setEsAdmin(true);
          window.sessionStorage.setItem("admin_angostura_ok", "1");
        } else {
          setEsAdmin(false);
          window.sessionStorage.removeItem("admin_angostura_ok");
        }
      })
      .catch(() => {
        if (activo) setEsAdmin(false);
      });

    const handlePanel = (e: Event) => {
      const custom = e as CustomEvent<boolean>;
      setPanelAbierto(Boolean(custom.detail));
    };

    const handleGaleria = (e: Event) => {
      const custom = e as CustomEvent<boolean>;
      setGaleriaAbierta(Boolean(custom.detail));
    };

    window.addEventListener("angostura:panel-hito", handlePanel);
    window.addEventListener("angostura:galeria-abierta", handleGaleria);

    return () => {
      activo = false;
      window.removeEventListener("angostura:panel-hito", handlePanel);
      window.removeEventListener("angostura:galeria-abierta", handleGaleria);
    };
  }, []);

  if (!esAdmin || galeriaAbierta) return null;

  return (
    <Link
      href="/admin/dashboard"
      className={`fixed top-4 z-50 inline-flex items-center gap-2 rounded-full border border-[#3662B2]/20 bg-white/95 px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#1e3a5f] shadow-lg backdrop-blur-md transition-all duration-300 group hover:border-[#00B2E6] hover:bg-[#00B2E6] hover:text-white ${
        panelAbierto ? "right-[456px]" : "right-4"
      }`}
    >
      <ArrowLeft className="h-3.5 w-3.5 text-[#00B2E6] transition group-hover:text-white" />
      <ShieldCheck className="h-3.5 w-3.5 text-[#00B2E6] transition group-hover:text-white" />
      Volver al Backoffice
    </Link>
  );
}