const Aplicacion = (() => {
  const raiz = document.getElementById("app");
  const SESION = "cuponera.sesion";
  const FALLBACK = { usuario: "ana", clave: "7" };

  let configuracion = FALLBACK;
  let vista = "cupones";
  let filtro = "todos";
  let cuponAbierto = null;

  const escrito = (valor) =>
    String(valor).replace(/[&<>"']/g, (car) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[car]
    );

  const codigoDe = (id) => {
    const suma = [...id].reduce((total, letra) => total + letra.charCodeAt(0), 0);
    return `KISS-${String((suma * 7) % 1000).padStart(3, "0")}-LOVE`;
  };

  const fechaLarga = (iso) =>
    new Intl.DateTimeFormat("es-ES", {
      day: "2-digit",
      month: "long",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));

  const autenticado = () => localStorage.getItem(SESION) === "1";

  const avisar = (mensaje) => {
    const aviso = document.createElement("div");
    aviso.className = "aviso";
    aviso.textContent = mensaje;
    document.body.appendChild(aviso);
    requestAnimationFrame(() => aviso.classList.add("aviso-visible"));
    setTimeout(() => {
      aviso.classList.remove("aviso-visible");
      setTimeout(() => aviso.remove(), 300);
    }, 2400);
  };

  const plantillaLogin = () => `
    <section class="pantalla-login">
      <div class="tarjeta-login">
        <div class="login-marca"><i data-lucide="heart"></i></div>
        <h1 class="login-titulo">Cuponera de Besos</h1>
        <p class="login-saludo">Hola, ${escrito(configuracion.usuario)}</p>
        <form class="login-formulario" data-accion="entrar" novalidate>
          <span class="login-usuario">@${escrito(configuracion.usuario)}</span>
          <label class="login-etiqueta" for="clave">Clave</label>
          <input
            class="login-clave"
            id="clave"
            name="clave"
            type="password"
            inputmode="numeric"
            autocomplete="current-password"
            maxlength="16"
            placeholder="••••"
            autofocus
          >
          <p class="login-error" data-error hidden>La clave no coincide</p>
          <button class="btn btn-primario btn-ancho" type="submit">Entrar</button>
        </form>
      </div>
    </section>`;

  const plantillaChips = () => `
    <div class="chips" role="tablist">
      ${CATEGORIAS.map(
        (cat) => `
        <button
          class="chip ${filtro === cat.id ? "chip-activo" : ""}"
          data-accion="filtrar"
          data-categoria="${cat.id}"
          role="tab"
          aria-selected="${filtro === cat.id}"
        >${cat.etiqueta}</button>`
      ).join("")}
    </div>`;

  const plantillaTarjeta = (cupon) => {
    const fecha = Cuponera.fechaDe(cupon.id);
    return `
      <article class="tarjeta ${fecha ? "tarjeta-canjeada" : ""}" data-accion="abrir" data-id="${cupon.id}" tabindex="0">
        <div class="tarjeta-icono"><i data-lucide="${cupon.icono}"></i></div>
        <h3 class="tarjeta-titulo">${escrito(cupon.titulo)}</h3>
        <p class="tarjeta-meta">${fecha ? "Canjeado" : "1 Beso • Desbloqueado"}</p>
        ${
          fecha
            ? `<span class="etiqueta-canjeada"><i data-lucide="check"></i> Canjeado</span>`
            : `<button class="btn btn-primario" type="button" data-accion="abrir" data-id="${cupon.id}">Canjear</button>`
        }
      </article>`;
  };

  const plantillaCupones = () => {
    const visibles = CUPONES.filter((c) => filtro === "todos" || c.categoria === filtro);
    return `
      <div class="zona-scroll">
        ${plantillaChips()}
        <div class="grid">
          ${visibles.map(plantillaTarjeta).join("")}
        </div>
      </div>`;
  };

  const plantillaCanjeados = () => {
    const canjeados = CUPONES.filter((c) => Cuponera.fechaDe(c.id));
    const total = CUPONES.length;
    const porcentaje = Math.round((canjeados.length / total) * 100);

    const lista = canjeados.length
      ? `<ul class="lista-canjes">
          ${canjeados
            .map(
              (cupon) => `
              <li class="item-canje" data-accion="abrir" data-id="${cupon.id}" tabindex="0">
                <span class="item-icono"><i data-lucide="${cupon.icono}"></i></span>
                <span class="item-texto">
                  <strong>${escrito(cupon.titulo)}</strong>
                  <small>${fechaLarga(Cuponera.fechaDe(cupon.id))}</small>
                </span>
                <span class="item-check"><i data-lucide="check"></i></span>
              </li>`
            )
            .join("")}
        </ul>`
      : `<div class="vacio">
          <span class="vacio-icono"><i data-lucide="mail"></i></span>
          <p>Todavía no has canjeado ningún beso.</p>
          <button class="btn btn-secundario" type="button" data-accion="ir" data-vista="cupones">Ver cupones</button>
        </div>`;

    return `
      <div class="zona-scroll">
        <div class="panel-progreso">
          <div class="progreso-texto">
            <span class="progreso-cifra">${canjeados.length} / ${total}</span>
            <span class="progreso-etiqueta">Canjeados</span>
          </div>
          <div class="progreso-barra"><span style="width:${porcentaje}%"></span></div>
        </div>
        ${lista}
        <div class="panel-copia">
          <button class="btn btn-copia" type="button" data-accion="copia">
            <i data-lucide="shield-check"></i> Copia de seguridad
          </button>
          <button class="btn btn-copia-secundaria" type="button" data-accion="pedir-restaurar">
            <i data-lucide="rotate-ccw"></i> Restaurar copia
          </button>
          <input type="file" accept="application/json" data-accion="restaurar" hidden>
          <button class="btn-salir" type="button" data-accion="salir">Cerrar sesión</button>
        </div>
      </div>`;
  };

  const plantillaDetalle = (cupon) => {
    const fecha = Cuponera.fechaDe(cupon.id);
    return `
      <section class="pantalla-detalle">
        <header class="cabecera-detalle">
          <button class="btn-volver" type="button" data-accion="volver">‹ Volver</button>
          <span class="corazon"><i data-lucide="heart"></i></span>
        </header>

        <div class="ticket ${fecha ? "ticket-canjeado" : ""}">
          <span class="ticket-distintivo">Cupón especial</span>
          <p class="ticket-vale">Vale por un</p>
          <h2 class="ticket-titulo">${escrito(cupon.titulo)}</h2>
          <div class="ticket-icono"><i data-lucide="${cupon.icono}"></i></div>
          <p class="ticket-detalle">${escrito(cupon.detalle)}</p>
          <p class="ticket-validez">Válido en cualquier momento • Sin fecha de expiración</p>
          <div class="ticket-perforado"></div>
          <p class="ticket-codigo">${codigoDe(cupon.id)}</p>
        </div>

        ${
          fecha
            ? `<p class="detalle-estado detalle-estado-hecho">Besos canjeados</p>
               <p class="detalle-fecha">Canjeado el ${fechaLarga(fecha)}</p>
               <p class="detalle-disponibles">Canjes disponibles: <strong>0 de 1</strong></p>`
            : `<button class="btn btn-primario btn-ancho btn-grande" type="button" data-accion="canjear" data-id="${cupon.id}">
                 Canjear este beso
               </button>
               <p class="detalle-pista"><i data-lucide="heart"></i> Confirma para validarlo juntos</p>
               <p class="detalle-disponibles">Canjes disponibles: <strong>1 de 1</strong></p>`
        }
      </section>`;
  };

  const plantillaCabecera = () => {
    const pendientes = CUPONES.length - Cuponera.totalCanjeados();
    return `
      <header class="cabecera">
        <div class="avatar">${escrito(configuracion.usuario.slice(0, 1).toUpperCase())}</div>
        <div class="cabecera-texto">
          <h1>Cuponera de Besos</h1>
          <p>Hola, ${escrito(configuracion.usuario)} • ${pendientes} Besos por canjear</p>
        </div>
        <span class="corazon"><i data-lucide="heart"></i></span>
        <button class="btn-salir-cabecera" type="button" data-accion="salir" aria-label="Cerrar sesión" title="Cerrar sesión">
          <i data-lucide="log-out"></i>
        </button>
      </header>`;
  };

  const plantillaNav = () => `
    <nav class="barra-nav">
      <button class="nav-item ${vista === "cupones" ? "nav-activo" : ""}" type="button" data-accion="ir" data-vista="cupones">
        <span class="nav-icono"><i data-lucide="ticket"></i></span>
        <span>Cupones</span>
      </button>
      <button class="nav-item ${vista === "canjeados" ? "nav-activo" : ""}" type="button" data-accion="ir" data-vista="canjeados">
        <span class="nav-icono"><i data-lucide="circle-check"></i></span>
        <span>Canjeados</span>
      </button>
    </nav>`;

  const pintarIconos = () => {
    if (window.lucide) window.lucide.createIcons();
  };

  const pintar = () => {
    if (!autenticado()) {
      raiz.innerHTML = plantillaLogin();
      pintarIconos();
      return;
    }
    if (cuponAbierto) {
      raiz.innerHTML = plantillaDetalle(cuponAbierto);
      pintarIconos();
      return;
    }
    raiz.innerHTML = `
      <div class="app-shell">
        ${plantillaCabecera()}
        ${vista === "cupones" ? plantillaCupones() : plantillaCanjeados()}
        ${plantillaNav()}
      </div>`;
    pintarIconos();
  };

  const entrar = (formulario) => {
    const campo = formulario.elements.clave;
    const error = formulario.querySelector("[data-error]");
    const valor = campo.value.trim();
    campo.classList.remove("campo-invalido");
    error.hidden = true;
    if (valor === String(configuracion.clave)) {
      localStorage.setItem(SESION, "1");
      pintar();
      return;
    }
    error.hidden = false;
    campo.classList.add("campo-invalido");
    campo.select();
  };

  const abrir = (id) => {
    cuponAbierto = CUPONES.find((c) => c.id === id) || null;
    pintar();
    window.scrollTo({ top: 0 });
  };

  const delegacion = (event) => {
    const destino = event.target.closest("[data-accion]");
    if (!destino) return;
    const accion = destino.dataset.accion;

    if (accion === "entrar" && event.type === "submit") {
      event.preventDefault();
      entrar(destino);
    }

    if (event.type !== "click") return;

    if (accion === "filtrar") {
      filtro = destino.dataset.categoria;
      pintar();
    }

    if (accion === "abrir") abrir(destino.dataset.id);

    if (accion === "volver") {
      cuponAbierto = null;
      pintar();
    }

    if (accion === "canjear") {
      Cuponera.canjear(destino.dataset.id);
      cuponAbierto = CUPONES.find((c) => c.id === destino.dataset.id) || null;
      pintar();
      avisar("Beso canjeado");
    }

    if (accion === "ir") {
      cuponAbierto = null;
      vista = destino.dataset.vista;
      pintar();
      window.scrollTo({ top: 0 });
    }

    if (accion === "copia") {
      Cuponera.copia();
      avisar("Copia de seguridad guardada");
    }

    if (accion === "pedir-restaurar") {
      raiz.querySelector('[data-accion="restaurar"]').click();
    }

    if (accion === "salir") {
      localStorage.removeItem(SESION);
      pintar();
    }
  };

  const restaurar = async (input) => {
    const archivo = input.files && input.files[0];
    if (!archivo) return;
    try {
      await Cuponera.restaurar(archivo);
      pintar();
      avisar("Copia restaurada");
    } catch {
      avisar("Esa copia no es válida");
    } finally {
      input.value = "";
    }
  };

  const iniciar = async () => {
    try {
      const respuesta = await fetch("/api/config", { headers: { Accept: "application/json" } });
      if (respuesta.ok) configuracion = await respuesta.json();
    } catch {
      configuracion = FALLBACK;
    }
    Cuponera.cargar();
    raiz.addEventListener("submit", delegacion);
    raiz.addEventListener("click", delegacion);
    raiz.addEventListener("change", (event) => {
      if (event.target.dataset.accion === "restaurar") restaurar(event.target);
    });
    raiz.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      const tarjeta = event.target.closest("[data-accion='abrir']");
      if (tarjeta && event.target === tarjeta) {
        event.preventDefault();
        abrir(tarjeta.dataset.id);
      }
    });
    pintar();
  };

  return { iniciar };
})();

Aplicacion.iniciar();
