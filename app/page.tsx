import MapaConDatos from "@/components/mapa/MapaConDatos";
import BotonVolverBackoffice from "@/components/admin/BotonVolverBackoffice";

export default function InicioPage() {
  return (
    <main id="contenido-principal" className="relative h-[100dvh] w-screen overflow-hidden">
      <BotonVolverBackoffice />
      <MapaConDatos />
    </main>
  );
}