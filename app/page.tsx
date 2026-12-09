import MapaTerritorial from "@/components/mapa/MapaTerritorial";
import { listarHitosAngostura } from "@/lib/persistenciaAngostura";
import { HITOS_ANGOSTURA_MOCK } from "@/data/hitosAngostura";

export const dynamic = "force-dynamic";

export default async function InicioPage() {
  // Carga los hitos desde PostgreSQL en el servidor.
  // Si la BD no está disponible, usa el mock para no romper el mapa.
  let hitos = HITOS_ANGOSTURA_MOCK;
  try {
    const desdeBD = await listarHitosAngostura();
    if (desdeBD.features.length > 0) {
      hitos = desdeBD;
    }
  } catch {
    // BD no disponible: sigue con el mock
  }

  return (
    <main id="contenido-principal" className="h-[100dvh] w-screen overflow-hidden">
      <MapaTerritorial hitos={hitos} />
    </main>
  );
}
