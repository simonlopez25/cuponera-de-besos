const Cuponera = (() => {
  const PRINCIPAL = "cuponera.datos";
  const RESPALDO = "cuponera.respaldo";
  const VERSION = 1;
  let memoria = null;

  const leer = (clave) => {
    try {
      const crudo = localStorage.getItem(clave);
      return crudo ? JSON.parse(crudo) : null;
    } catch {
      return null;
    }
  };

  const escribir = (clave, valor) => {
    try {
      localStorage.setItem(clave, JSON.stringify(valor));
      return true;
    } catch {
      return false;
    }
  };

  const esValido = (datos) =>
    Boolean(datos) &&
    datos.version === VERSION &&
    typeof datos.canjeados === "object" &&
    datos.canjeados !== null &&
    !Array.isArray(datos.canjeados);

  const nuevo = () => ({ version: VERSION, canjeados: {}, respaldoEn: null });

  const guardar = (datos) => {
    memoria = datos;
    escribir(PRINCIPAL, datos);
    escribir(RESPALDO, { ...datos, respaldoEn: new Date().toISOString() });
    return memoria;
  };

  const cargar = () => {
    const principal = leer(PRINCIPAL);
    if (esValido(principal)) {
      memoria = principal;
      return memoria;
    }
    const respaldo = leer(RESPALDO);
    if (esValido(respaldo)) return guardar({ version: VERSION, canjeados: respaldo.canjeados });
    return guardar(nuevo());
  };

  const estado = () => memoria || cargar();

  const canjear = (id) => {
    const datos = estado();
    datos.canjeados[id] = new Date().toISOString();
    return guardar(datos);
  };

  const fechaDe = (id) => estado().canjeados[id] || null;

  const totalCanjeados = () => Object.keys(estado().canjeados).length;

  const copia = () => {
    const contenido = JSON.stringify(estado(), null, 2);
    const blob = new Blob([contenido], { type: "application/json" });
    const enlace = document.createElement("a");
    enlace.href = URL.createObjectURL(blob);
    enlace.download = `cuponera-copia-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
  };

  const restaurar = async (archivo) => {
    const texto = await archivo.text();
    const datos = JSON.parse(texto);
    if (!esValido(datos)) throw new Error("copia-invalida");
    return guardar({ version: VERSION, canjeados: datos.canjeados });
  };

  return { cargar, estado, canjear, fechaDe, totalCanjeados, copia, restaurar };
})();
