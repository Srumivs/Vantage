(function () {
  const URL_CONFIG = "https://script.google.com/macros/s/AKfycbwemVWKI6HUx5BAAXTEnSH8LcxgDVBa6PFBlDxRO5VIE9sSKZrInRLRCBglh2rtiIPS/exec";
  const LLAVE = 'modoNavidadVantage';
  const LLAVE_REVISION = 'modoNavidadVantageRevisado';
  const MINUTOS_ENTRE_REVISIONES = 5;
  const ANCHO_LUZ = 46;

  const raiz = document.documentElement;
  const contenedorLuces = document.getElementById('luces-navidad');
  const contenedorNieve = document.getElementById('nieve-navidad');
  const menosMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)');

  let activo = false;
  let cantidadLuces = 0;
  let cantidadCopos = 0;
  let temporizadorResize = null;

  // Estado guardado en este navegador

  function leerEstado() {
    try {
      return localStorage.getItem(LLAVE) === 'true';
    } catch (error) {
      return false;
    }
  }

  function guardarEstado(valor) {
    try {
      localStorage.setItem(LLAVE, valor ? 'true' : 'false');
    } catch (error) {
      // sin almacenamiento: solo se aplica en esta página
    }
  }

  function marcarRevision() {
    try {
      localStorage.setItem(LLAVE_REVISION, String(Date.now()));
    } catch (error) {
      // sin almacenamiento: no pasa nada
    }
  }

  function debeRevisar() {
    try {
      const ultima = Number(localStorage.getItem(LLAVE_REVISION)) || 0;
      return Date.now() - ultima > MINUTOS_ENTRE_REVISIONES * 60 * 1000;
    } catch (error) {
      return true;
    }
  }

  // Preguntar al servidor si el modo está activo

  function sincronizarConServidor() {
    if (!URL_CONFIG || URL_CONFIG.indexOf('PEGA_AQUI') === 0) return;
    if (!debeRevisar()) return;

    fetch(URL_CONFIG + '?accion=config', { cache: 'no-store' })
      .then(function (respuesta) { return respuesta.json(); })
      .then(function (resultado) {
        if (typeof resultado.modoNavidad !== 'boolean') return;

        marcarRevision();
        guardarEstado(resultado.modoNavidad);

        if (resultado.modoNavidad !== activo) {
          aplicar(resultado.modoNavidad);
        }
      })
      .catch(function () {
        // sin conexión: se queda como estaba
      });
  }

  // Logos

  function cambiarLogos(encendido) {
    document.querySelectorAll('img[data-src-navidad]').forEach(function (img) {
      // se guarda el logo original la primera vez
      if (!img.dataset.srcOriginal) {
        img.dataset.srcOriginal = img.getAttribute('src');
      }

      if (encendido) {
        // si el logo navideño no carga, vuelve al original
        img.addEventListener('error', function () {
          img.setAttribute('src', img.dataset.srcOriginal);
        }, { once: true });

        img.setAttribute('src', img.dataset.srcNavidad);
      } else {
        img.setAttribute('src', img.dataset.srcOriginal);
      }
    });
  }

  // Luces

  function crearLuces() {
    if (!contenedorLuces) return;

    const cantidad = Math.ceil(window.innerWidth / ANCHO_LUZ) + 1;

    if (cantidad === cantidadLuces && contenedorLuces.childElementCount > 0) return;

    cantidadLuces = cantidad;
    contenedorLuces.innerHTML = '';

    const fragmento = document.createDocumentFragment();

    for (let i = 0; i < cantidad; i++) {
      const luz = document.createElement('div');
      luz.className = 'luz';
      fragmento.appendChild(luz);
    }

    contenedorLuces.appendChild(fragmento);
  }

  // Nieve

  function numeroDeCopos() {
    return window.innerWidth < 600 ? 28 : 55;
  }

  function aleatorio(minimo, maximo) {
    return minimo + Math.random() * (maximo - minimo);
  }

  function crearNieve() {
    if (!contenedorNieve) return;

    if (menosMovimiento.matches) {
      contenedorNieve.innerHTML = '';
      cantidadCopos = 0;
      return;
    }

    const cantidad = numeroDeCopos();

    if (cantidad === cantidadCopos && contenedorNieve.childElementCount > 0) return;

    cantidadCopos = cantidad;
    contenedorNieve.innerHTML = '';

    const fragmento = document.createDocumentFragment();

    for (let i = 0; i < cantidad; i++) {
      const copo = document.createElement('div');
      copo.className = 'copo';

      const tamano = aleatorio(3, 7);
      // los copos grandes caen un poco más rápido
      const duracion = aleatorio(9, 17) - (tamano - 3) * 0.8;

      copo.style.setProperty('--x', aleatorio(0, 100).toFixed(1) + '%');
      copo.style.setProperty('--tam', tamano.toFixed(1) + 'px');
      copo.style.setProperty('--dur', duracion.toFixed(1) + 's');
      // retraso negativo: al abrir la página ya hay copos a medio caer
      copo.style.setProperty('--retraso', '-' + aleatorio(0, duracion).toFixed(1) + 's');
      copo.style.setProperty('--deriva', aleatorio(-45, 45).toFixed(0) + 'px');
      copo.style.setProperty('--op', aleatorio(0.5, 0.95).toFixed(2));

      fragmento.appendChild(copo);
    }

    contenedorNieve.appendChild(fragmento);
  }

  function limpiarDecoracion() {
    if (contenedorLuces) contenedorLuces.innerHTML = '';
    if (contenedorNieve) contenedorNieve.innerHTML = '';
    cantidadLuces = 0;
    cantidadCopos = 0;
  }

  // Encender / apagar

  function aplicar(encendido) {
    activo = Boolean(encendido);

    raiz.classList.toggle('modo-navideno', activo);
    cambiarLogos(activo);

    if (activo) {
      crearLuces();
      crearNieve();
    } else {
      limpiarDecoracion();
    }
  }

  // Si cambia el ancho de la pantalla, se ajustan las luces y los copos
  window.addEventListener('resize', function () {
    if (!activo) return;

    clearTimeout(temporizadorResize);
    temporizadorResize = setTimeout(function () {
      crearLuces();
      crearNieve();
    }, 250);
  });

  // Si cambia en otra pestaña, esta se actualiza sola
  window.addEventListener('storage', function (evento) {
    if (evento.key === LLAVE) aplicar(leerEstado());
  });

  // Si la persona activa "reducir movimiento" con la página abierta
  if (menosMovimiento.addEventListener) {
    menosMovimiento.addEventListener('change', function () {
      if (activo) crearNieve();
    });
  }

  // Al volver a una pestaña que llevaba rato abierta, se revisa otra vez
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) sincronizarConServidor();
  });

  // Para usar desde la consola o desde otros archivos
  window.VantageNavidad = {
    aplicar: aplicar,
    probar: function (encendido) {
      guardarEstado(encendido);
      marcarRevision();
      aplicar(encendido);
    }
  };

  aplicar(leerEstado());
  sincronizarConServidor();
})();