const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwemVWKI6HUx5BAAXTEnSH8LcxgDVBa6PFBlDxRO5VIE9sSKZrInRLRCBglh2rtiIPS/exec";

// ---------- NAV ----------

const nav = document.getElementById('nav-principal');
const logo = document.querySelector('.logo');
const btnHamburguesa = document.querySelector('.btn-hamburguesa');
const menu = document.querySelector('.menu');
const linksMenu = document.querySelectorAll('.menu a');

logo.addEventListener('click', function (evento) {
  evento.stopPropagation();
  nav.classList.toggle('expandido');

  if (!nav.classList.contains('expandido')) {
    menu.classList.remove('activo');
  }
});

document.addEventListener('click', function (evento) {
  const clickFueraDelNav = !nav.contains(evento.target);

  if (clickFueraDelNav) {
    nav.classList.remove('expandido');
    menu.classList.remove('activo');
  }
});

btnHamburguesa.addEventListener('click', function (evento) {
  evento.stopPropagation();
  menu.classList.toggle('activo');
});

linksMenu.forEach(function (link) {
  link.addEventListener('click', function () {
    nav.classList.remove('expandido');
    menu.classList.remove('activo');
  });
});

// ---------- INDICADOR DE SESIÓN ----------

const btnIrLogin = document.getElementById('btn-ir-login');
const sesionActiva = document.getElementById('sesion-activa');
const nickSesion = document.getElementById('nick-sesion');
const btnCerrarSesion = document.getElementById('btn-cerrar-sesion');

const nickGuardado = localStorage.getItem('nickVantage');

if (nickGuardado) {
  btnIrLogin.style.display = 'none';
  sesionActiva.style.display = 'flex';
  nickSesion.textContent = nickGuardado;
} else {
  btnIrLogin.style.display = 'inline-block';
  sesionActiva.style.display = 'none';
}

btnCerrarSesion.addEventListener('click', function () {
  localStorage.removeItem('nickVantage');
  localStorage.removeItem('contrasenaVantage');
  localStorage.removeItem('esAdminVantage');
  window.location.reload();
});

// ---------- LINK DE PANEL ADMIN EN EL NAV ----------

const itemPanelAdmin = document.getElementById('item-panel-admin');

if (itemPanelAdmin && localStorage.getItem('esAdminVantage') === 'true') {
  itemPanelAdmin.style.display = 'list-item';
}

const itemMiCuenta = document.getElementById('item-mi-cuenta');

if (itemMiCuenta && localStorage.getItem('nickVantage')) {
  itemMiCuenta.style.display = 'list-item';
}

// ---------- NOVEDADES EN INICIO ----------

const listaNovedadesInicio = document.getElementById('lista-novedades-inicio');

if (listaNovedadesInicio) {
  fetch(APPS_SCRIPT_URL + '?accion=novedades')
    .then(function (respuesta) { return respuesta.json(); })
    .then(function (novedades) {
      novedades.forEach(function (novedad) {
        const li = document.createElement('li');
        li.innerHTML =
          '<span class="fecha">' + novedad.fecha + '</span>' +
          '<p>' + novedad.texto + '</p>';
        listaNovedadesInicio.appendChild(li);
      });
    });
}

// ---------- AVISOS EN INICIO (carrusel de posters) ----------

const AVISOS_PRUEBA = [
];

const carruselAvisos = document.getElementById('carrusel-avisos');
const pistaAvisos = document.getElementById('pista-avisos');
const mensajeAvisos = document.getElementById('mensaje-avisos');

function iniciarCarruselAvisos() {
  const VELOCIDAD = 40;           // ps
  const PAUSA_TRAS_TOCAR = 1500;  // ms
  const COPIAS_POR_LADO = 2;

  const menosMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)');

  let avisos = [];
  let bucle = false;
  let ciclo = 0;
  let posicion = 0;
  let ultimoLeido = 0;
  let idAnimacion = null;
  let ultimoTiempo = 0;

  let sobreCarrusel = false;
  let tocando = false;
  let enfocado = false;
  let arrastrando = false;
  let huboArrastre = false;
  let pausaHasta = 0;

  let inicioX = 0;
  let inicioScroll = 0;
  let temporizadorAjuste = null;
  let temporizadorResize = null;
  let anchoAnterior = window.innerWidth;

  // Datos

  function obtenerAvisos() {
    if (AVISOS_PRUEBA.length > 0) {
      return Promise.resolve(AVISOS_PRUEBA);
    }

    return fetch(APPS_SCRIPT_URL + '?accion=avisos')
      .then(function (respuesta) { return respuesta.json(); });
  }

  function esEnlaceSeguro(enlace) {
    try {
      const url = new URL(enlace, window.location.href);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch (error) {
      return false;
    }
  }

  // Posters

  function crearPoster(aviso, esCopia) {
    const conLink = esEnlaceSeguro(aviso.enlace);
    const poster = document.createElement(conLink ? 'a' : 'div');
    poster.className = 'poster-aviso';

    if (conLink) {
      poster.href = aviso.enlace;
      poster.draggable = false;
    }

    const imagen = document.createElement('img');
    imagen.src = aviso.imagen;
    imagen.alt = esCopia ? '' : (aviso.titulo || 'Aviso');
    imagen.draggable = false;
    imagen.decoding = 'async';
    poster.appendChild(imagen);

    if (esCopia) {
      poster.setAttribute('aria-hidden', 'true');
      poster.tabIndex = -1;
    }

    return poster;
  }

  function construir() {
    detenerAnimacion();
    pistaAvisos.innerHTML = '';
    mensajeAvisos.textContent = '';
    bucle = false;
    ciclo = 0;

    if (avisos.length === 0) {
      mensajeAvisos.textContent = 'Por ahora no hay avisos.';
      return;
    }

    avisos.forEach(function (aviso) {
      pistaAvisos.appendChild(crearPoster(aviso, false));
    });

    const posters = pistaAvisos.children;
    const primero = posters[0];
    const ultimo = posters[posters.length - 1];
    const separacion = parseFloat(getComputedStyle(pistaAvisos).columnGap) || 0;

    ciclo = ultimo.offsetLeft + ultimo.offsetWidth + separacion - primero.offsetLeft;
    bucle = ciclo > carruselAvisos.clientWidth;

    const sePuedeMover = pistaAvisos.scrollWidth > carruselAvisos.clientWidth;
    carruselAvisos.style.cursor = (bucle || sePuedeMover) ? '' : 'default';

    if (!bucle) {
      carruselAvisos.scrollLeft = 0;
      return;
    }

    const antes = document.createDocumentFragment();
    for (let i = 0; i < COPIAS_POR_LADO; i++) {
      avisos.forEach(function (aviso) {
        antes.appendChild(crearPoster(aviso, true));
      });
    }
    pistaAvisos.insertBefore(antes, pistaAvisos.firstChild);

    for (let i = 0; i < COPIAS_POR_LADO; i++) {
      avisos.forEach(function (aviso) {
        pistaAvisos.appendChild(crearPoster(aviso, true));
      });
    }

    carruselAvisos.scrollLeft = ciclo * COPIAS_POR_LADO;
    posicion = carruselAvisos.scrollLeft;
    ultimoLeido = posicion;

    iniciarAnimacion();
  }

  // Bucle infinito

  function ajustarBucle() {
    if (!bucle || ciclo <= 0) return 0;

    const minimo = ciclo * COPIAS_POR_LADO;
    const maximo = ciclo * (COPIAS_POR_LADO + 1);
    let actual = carruselAvisos.scrollLeft;
    let desplazamiento = 0;

    while (actual >= maximo) {
      actual -= ciclo;
      desplazamiento -= ciclo;
    }

    while (actual < minimo) {
      actual += ciclo;
      desplazamiento += ciclo;
    }

    if (desplazamiento !== 0) {
      carruselAvisos.scrollLeft = actual;
      ultimoLeido = carruselAvisos.scrollLeft;
      posicion += desplazamiento;
    }

    return desplazamiento;
  }

  function programarAjuste() {
    clearTimeout(temporizadorAjuste);
    temporizadorAjuste = setTimeout(function () {
      if (!tocando && !arrastrando) ajustarBucle();
    }, 200);
  }

  // Movimiento automático

  function estaPausado() {
    return sobreCarrusel || tocando || enfocado || arrastrando || Date.now() < pausaHasta;
  }

  function animar(tiempo) {
    const segundos = Math.min(tiempo - ultimoTiempo, 100) / 1000;
    ultimoTiempo = tiempo;

    if (estaPausado()) {
      posicion = carruselAvisos.scrollLeft;
      ultimoLeido = posicion;
    } else {
      posicion += VELOCIDAD * segundos;
      carruselAvisos.scrollLeft = posicion;
      ultimoLeido = carruselAvisos.scrollLeft;
      ajustarBucle();
    }

    idAnimacion = requestAnimationFrame(animar);
  }

  function iniciarAnimacion() {
    if (!bucle || menosMovimiento.matches) return;
    ultimoTiempo = performance.now();
    idAnimacion = requestAnimationFrame(animar);
  }

  function detenerAnimacion() {
    cancelAnimationFrame(idAnimacion);
  }

  // Pausas

  carruselAvisos.addEventListener('pointerenter', function (evento) {
    if (evento.pointerType === 'mouse') sobreCarrusel = true;
  });

  carruselAvisos.addEventListener('pointerleave', function (evento) {
    if (evento.pointerType === 'mouse') sobreCarrusel = false;
  });

  carruselAvisos.addEventListener('touchstart', function () {
    tocando = true;
  }, { passive: true });

  function soltarDedo() {
    tocando = false;
    pausaHasta = Date.now() + PAUSA_TRAS_TOCAR;
    programarAjuste();
  }

  carruselAvisos.addEventListener('touchend', soltarDedo);
  carruselAvisos.addEventListener('touchcancel', soltarDedo);

  carruselAvisos.addEventListener('wheel', function () {
    pausaHasta = Date.now() + PAUSA_TRAS_TOCAR;
  }, { passive: true });

  carruselAvisos.addEventListener('focusin', function (evento) {
    if (evento.target.matches(':focus-visible')) enfocado = true;
  });

  carruselAvisos.addEventListener('focusout', function () {
    enfocado = false;
  });

  // si el movimiento no lo hizo la computadora, lo hizo la persona
  carruselAvisos.addEventListener('scroll', function () {
    if (!bucle) return;

    if (Math.abs(carruselAvisos.scrollLeft - ultimoLeido) >= 1) {
      pausaHasta = Date.now() + 600;
      programarAjuste();
    }
  });

  // Arrastrar con el mouse/dedo

  carruselAvisos.addEventListener('pointerdown', function (evento) {
    if (evento.pointerType !== 'mouse' || evento.button !== 0) return;

    arrastrando = true;
    huboArrastre = false;
    inicioX = evento.clientX;
    inicioScroll = carruselAvisos.scrollLeft;
    carruselAvisos.classList.add('arrastrando');

    window.addEventListener('pointermove', alMoverMouse);
    window.addEventListener('pointerup', alSoltarMouse);
  });

  function alMoverMouse(evento) {
    const diferencia = evento.clientX - inicioX;

    if (Math.abs(diferencia) > 5) huboArrastre = true;

    carruselAvisos.scrollLeft = inicioScroll - diferencia;
    inicioScroll += ajustarBucle();

    posicion = carruselAvisos.scrollLeft;
    ultimoLeido = posicion;
  }

  function alSoltarMouse() {
    arrastrando = false;
    carruselAvisos.classList.remove('arrastrando');
    pausaHasta = Date.now() + 800;
    programarAjuste();

    window.removeEventListener('pointermove', alMoverMouse);
    window.removeEventListener('pointerup', alSoltarMouse);

    setTimeout(function () { huboArrastre = false; }, 50);
  }

  // si fue un arrastre, no abre el link del poster
  carruselAvisos.addEventListener('click', function (evento) {
    if (huboArrastre) {
      evento.preventDefault();
      evento.stopPropagation();
      huboArrastre = false;
    }
  }, true);

  carruselAvisos.addEventListener('dragstart', function (evento) {
    evento.preventDefault();
  });

  // Si cambia el ancho de la pantalla, se arma de nuevo

  window.addEventListener('resize', function () {
    clearTimeout(temporizadorResize);
    temporizadorResize = setTimeout(function () {
      if (window.innerWidth !== anchoAnterior) {
        anchoAnterior = window.innerWidth;
        construir();
      }
    }, 250);
  });

  // Arranque

  obtenerAvisos()
    .then(function (lista) {
      if (!Array.isArray(lista)) throw new Error('Respuesta no válida');

      avisos = lista.filter(function (aviso) {
        return aviso && typeof aviso.imagen === 'string' && aviso.imagen !== '';
      });

      construir();
    })
    .catch(function () {
      mensajeAvisos.textContent = 'No se pudieron cargar los avisos.';
    });
}

if (carruselAvisos && pistaAvisos && mensajeAvisos) {
  iniciarCarruselAvisos();
}