// ==========================================================================
// Funcionalidad Principal de HUBPAC OS
// ==========================================================================

const FONDO_POR_DEFECTO = "img/fondos/7.jpg";

const CERTIFICADOS = [
  "Certificado - Administración de Sitios Web con WordPress.pdf",
  "Certificado - Configuración de un servicio SSH en Linux.pdf",
  "Certificado - Creación de Directorios Compartidos en Linux.pdf",
  "Certificado - Curso de OpenShift.pdf",
  "Certificado - Curso Online de Introducción a Cloud Computing.pdf",
  "Certificado - Desarrollo de Aplicaciones Web con Node.js y Express.pdf",
  "Certificado - Dominando ChatGPT con la API de OpenAI.pdf",
  "Certificado - Fundamentos de Javascript.pdf",
  "Certificado - Gestión de RedHat en un Entorno Cloud con AWS.pdf",
  "Certificado - HTML5 y CSS3.pdf",
  "Certificado - Interconexión de Redes TCP-IP mediante Linux GNU.pdf",
  "Certificado - Introducción a la Virtualización.pdf",
  "Certificado - Linux Desde Cero.pdf",
  "Certificado - Patrones de Diseño con Javascript.pdf",
  "Certificado - PowerShell Principiantes.pdf",
  "Certificado - Python 3 desde cero.pdf",
  "Certificado - Responsive Web Design.pdf",
  "Certificado - Servidor Apache2.pdf",
  "Certificado - WooCommerce Instalación y Configuración.pdf",
  "Certificado - WordPress Construcción de Sitios Web.pdf",
  "Certificado - WordPress Instalación y Configuración.pdf",
  "Certificado - PHP Fundamentos.pdf",
  "Certificado - PHP Ampliando Conceptos.pdf",
];

const PDFJS_VERSION = "3.11.174";
let documentoCertificado = null;
let tareaRenderCertificado = null;
let tareaCargaCertificado = null;
let idCargaCertificado = 0;
let idRenderCertificado = 0;
let paginaCertificado = 1;
let zoomCertificado = 1;

document.addEventListener("DOMContentLoaded", () => {
  // Inicializar reloj del sistema
  actualizarReloj();
  setInterval(actualizarReloj, 1000);
  inicializarCertificados();

  // Cargar fondo de pantalla guardado (si existe y es válido)
  let fondoGuardado = localStorage.getItem("hubpac-wallpaper");
  if (
    !fondoGuardado ||
    fondoGuardado === "undefined" ||
    fondoGuardado === "null" ||
    !fondoGuardado.startsWith("http")
  ) {
    fondoGuardado = FONDO_POR_DEFECTO;
  }
  changeWallpaper(fondoGuardado, null);

  // Marcar miniatura activa en configuración
  document.querySelectorAll(".wallpaper-thumb").forEach((miniatura) => {
    const attrOnclick = miniatura.getAttribute("onclick") || "";
    if (attrOnclick.includes(fondoGuardado)) {
      miniatura.classList.add("active");
    } else {
      miniatura.classList.remove("active");
    }
  });

  // Habilitar arrastre de ventanas
  configurarVentanasArrastrables();
});

function inicializarCertificados() {
  const lista = document.getElementById("certificates-list");
  if (!lista) return;

  const tituloVista = document.getElementById("certificate-viewer-title");
  const enlaceAbrir = document.getElementById("certificate-open-link");
  const estado = document.getElementById("certificate-status");
  const botonesControl = document.querySelectorAll(".certificate-control-btn");

  const seleccionarCertificado = (archivo, boton) => {
    const url = encodeURI(`certificados/${archivo}`);
    tituloVista.textContent = archivo
      .replace(/^Certificado - /, "")
      .replace(/\.pdf$/i, "");
    enlaceAbrir.href = url;
    cargarCertificado(url);

    lista.querySelectorAll(".certificate-list-item").forEach((item) => {
      item.classList.remove("active");
      item.setAttribute("aria-pressed", "false");
    });
    boton.classList.add("active");
    boton.setAttribute("aria-pressed", "true");
  };

  document
    .getElementById("certificate-previous")
    .addEventListener("click", () => {
      if (paginaCertificado > 1) {
        paginaCertificado -= 1;
        renderizarPaginaCertificado();
      }
    });
  document.getElementById("certificate-next").addEventListener("click", () => {
    if (
      documentoCertificado &&
      paginaCertificado < documentoCertificado.numPages
    ) {
      paginaCertificado += 1;
      renderizarPaginaCertificado();
    }
  });
  document
    .getElementById("certificate-zoom-out")
    .addEventListener("click", () => {
      zoomCertificado = Math.max(0.5, zoomCertificado - 0.1);
      renderizarPaginaCertificado();
    });
  document
    .getElementById("certificate-zoom-in")
    .addEventListener("click", () => {
      zoomCertificado = Math.min(2, zoomCertificado + 0.1);
      renderizarPaginaCertificado();
    });
  document
    .getElementById("certificate-zoom-fit")
    .addEventListener("click", () => {
      zoomCertificado = 1;
      renderizarPaginaCertificado();
    });
  window.addEventListener("resize", renderizarPaginaCertificado);
  if (window.pdfjsLib) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}/pdf.worker.min.js`;
  }

  CERTIFICADOS.forEach((archivo) => {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "certificate-list-item";
    boton.setAttribute("aria-pressed", "false");

    const icono = document.createElement("i");
    icono.className = "fa-solid fa-file-pdf text-danger";
    icono.setAttribute("aria-hidden", "true");

    const nombre = document.createElement("span");
    nombre.textContent = archivo
      .replace(/^Certificado - /, "")
      .replace(/\.pdf$/i, "");

    boton.append(icono, nombre);
    boton.addEventListener("click", () =>
      seleccionarCertificado(archivo, boton),
    );
    lista.appendChild(boton);
  });

  const primerCertificado = lista.querySelector(".certificate-list-item");
  if (primerCertificado) {
    seleccionarCertificado(CERTIFICADOS[0], primerCertificado);
  }

  function cargarCertificado(url) {
    idCargaCertificado += 1;
    const idCargaActual = idCargaCertificado;
    if (tareaCargaCertificado) tareaCargaCertificado.destroy();
    if (documentoCertificado) documentoCertificado.destroy();
    tareaCargaCertificado = null;
    documentoCertificado = null;
    idRenderCertificado += 1;
    if (tareaRenderCertificado) tareaRenderCertificado.cancel();
    tareaRenderCertificado = null;
    botonesControl.forEach((boton) => {
      boton.disabled = true;
    });
    estado.textContent = "Cargando certificado…";
    estado.hidden = false;
    document.getElementById("certificate-canvas").hidden = true;

    if (!window.pdfjsLib) {
      const error = new Error("No se pudo cargar el visor PDF.");
      console.error(error);
      estado.textContent =
        "No se pudo cargar el visor. Puedes abrir el certificado aparte.";
      return;
    }

    const tareaCarga = window.pdfjsLib.getDocument(url);
    tareaCargaCertificado = tareaCarga;
    tareaCarga.promise
      .then((documento) => {
        if (idCargaActual !== idCargaCertificado) {
          documento.destroy();
          return;
        }
        tareaCargaCertificado = null;
        documentoCertificado = documento;
        paginaCertificado = 1;
        zoomCertificado = 1;
        estado.hidden = true;
        document.getElementById("certificate-canvas").hidden = false;
        renderizarPaginaCertificado();
      })
      .catch((error) => {
        if (idCargaActual !== idCargaCertificado) return;
        console.error("Error al cargar el certificado:", error);
        estado.textContent =
          "No se pudo visualizar este certificado. Puedes abrir el PDF aparte.";
      });
  }
}

async function renderizarPaginaCertificado() {
  if (!documentoCertificado) return;

  const idRenderActual = ++idRenderCertificado;
  const documento = documentoCertificado;
  const numeroPagina = paginaCertificado;
  const zoom = zoomCertificado;
  if (tareaRenderCertificado) tareaRenderCertificado.cancel();
  tareaRenderCertificado = null;

  const lienzo = document.getElementById("certificate-canvas");
  const contenedor = document.getElementById("certificate-page-container");
  const ancho = contenedor.clientWidth - 48;
  const alto = contenedor.clientHeight - 48;
  if (ancho <= 0 || alto <= 0) return;

  try {
    const pagina = await documento.getPage(numeroPagina);
    if (idRenderActual !== idRenderCertificado) return;
    const tamanoOriginal = pagina.getViewport({ scale: 1 });
    const escalaAjustada = Math.min(
      ancho / tamanoOriginal.width,
      alto / tamanoOriginal.height,
    );
    const escala = escalaAjustada * zoom;
    const viewport = pagina.getViewport({ scale: escala });
    const escalaPantalla = window.devicePixelRatio || 1;
    const contexto = lienzo.getContext("2d");

    lienzo.width = Math.floor(viewport.width * escalaPantalla);
    lienzo.height = Math.floor(viewport.height * escalaPantalla);
    lienzo.style.width = `${Math.floor(viewport.width)}px`;
    lienzo.style.height = `${Math.floor(viewport.height)}px`;

    const tareaRender = pagina.render({
      canvasContext: contexto,
      viewport,
      transform:
        escalaPantalla === 1
          ? null
          : [escalaPantalla, 0, 0, escalaPantalla, 0, 0],
    });
    tareaRenderCertificado = tareaRender;
    await tareaRender.promise;
    if (idRenderActual !== idRenderCertificado) return;

    document.getElementById("certificate-page-number").textContent =
      String(numeroPagina);
    document.getElementById("certificate-page-total").textContent = String(
      documento.numPages,
    );
    document.getElementById("certificate-zoom-level").textContent =
      `${Math.round(zoom * 100)}%`;
    document.getElementById("certificate-previous").disabled =
      numeroPagina <= 1;
    document.getElementById("certificate-next").disabled =
      numeroPagina >= documento.numPages;
    document.getElementById("certificate-zoom-out").disabled = zoom <= 0.5;
    document.getElementById("certificate-zoom-in").disabled = zoom >= 2;
    document.getElementById("certificate-zoom-fit").disabled = false;
  } catch (error) {
    if (idRenderActual !== idRenderCertificado) return;
    if (error.name !== "RenderingCancelledException") {
      console.error("Error al dibujar el certificado:", error);
      const estado = document.getElementById("certificate-status");
      estado.textContent = "No se pudo dibujar la página del certificado.";
      estado.hidden = false;
      lienzo.hidden = true;
    }
  }
}

// ==========================================================================
// Gestión de Capas y Profundidad (Z-Index)
// ==========================================================================
let mayorZ = 10;

function bringToFront(windowId) {
  mayorZ++;
  const ventana = document.getElementById(windowId);
  if (!ventana) return;
  ventana.style.zIndex = mayorZ;

  // Remover clase activa de todas las ventanas y activar la actual
  document
    .querySelectorAll(".os-window")
    .forEach((v) => v.classList.remove("active"));
  ventana.classList.add("active");
}

// ==========================================================================
// Control de Ventanas (Abrir, Cerrar, Maximizar, Minimizar)
// ==========================================================================
function openWindow(appId) {
  const ventana = document.getElementById(`window-${appId}`);
  if (ventana) {
    ventana.style.display = "flex";
    bringToFront(`window-${appId}`);

    // Actualizar indicador en el Dock
    const itemDock = document.getElementById(`dock-${appId}`);
    if (itemDock) {
      itemDock.classList.add("is-open");
    }

    // En pantallas móviles abrir directamente maximizada
    if (window.innerWidth <= 480) {
      ventana.classList.add("maximized");
    }

    if (appId === "certificates") {
      requestAnimationFrame(renderizarPaginaCertificado);
    }

    // Reiniciar animación de apertura
    ventana.style.animation = "none";
    ventana.offsetHeight; /* Forzar reflujo */
    ventana.style.animation = "popIn 0.28s cubic-bezier(0.16, 1, 0.3, 1)";
  }
}

function closeWindow(appId) {
  const ventana = document.getElementById(`window-${appId}`);
  if (ventana) {
    ventana.style.display = "none";
    ventana.classList.remove("maximized");

    // Remover indicador en el Dock
    const itemDock = document.getElementById(`dock-${appId}`);
    if (itemDock) {
      itemDock.classList.remove("is-open");
    }
  }
}

function toggleMaximize(appId) {
  const ventana = document.getElementById(`window-${appId}`);
  if (ventana) {
    ventana.classList.toggle("maximized");
    bringToFront(`window-${appId}`);
  }
}

function minimizeWindow(appId) {
  const ventana = document.getElementById(`window-${appId}`);
  if (ventana) {
    ventana.style.animation = "popOut 0.25s ease forwards";
    setTimeout(() => {
      ventana.style.display = "none";
      ventana.style.animation = "";
      const itemDock = document.getElementById(`dock-${appId}`);
      if (itemDock) {
        itemDock.classList.remove("is-open");
      }
    }, 250);
  }
}

// ==========================================================================
// Reloj del Sistema
// ==========================================================================
function actualizarReloj() {
  const ahora = new Date();
  const horaTexto = ahora.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  const elementoReloj = document.getElementById("clock");
  if (elementoReloj) {
    elementoReloj.textContent = horaTexto;
  }
}

// ==========================================================================
// Arrastre de Ventanas
// ==========================================================================
function configurarVentanasArrastrables() {
  const ventanas = document.querySelectorAll(".os-window");

  ventanas.forEach((ventana) => {
    const cabecera = ventana.querySelector(".window-header");
    if (!cabecera) return;

    // Traer al frente al hacer clic en cualquier parte de la ventana
    ventana.addEventListener("mousedown", () => {
      bringToFront(ventana.id);
    });

    let arrastrando = false;
    let compensacionX, compensacionY;

    cabecera.addEventListener("mousedown", (e) => {
      arrastrando = true;
      compensacionX = e.clientX - ventana.offsetLeft;
      compensacionY = e.clientY - ventana.offsetTop;
      ventana.style.transition = "none"; // Desactivar transición durante el arrastre
    });

    document.addEventListener("mousemove", (e) => {
      if (arrastrando) {
        const nuevaX = e.clientX - compensacionX;
        const nuevaY = e.clientY - compensacionY;

        ventana.style.left = `${nuevaX}px`;
        ventana.style.top = `${nuevaY}px`;
      }
    });

    document.addEventListener("mouseup", () => {
      if (arrastrando) {
        arrastrando = false;
        ventana.style.transition = ""; // Restaurar transición
      }
    });
  });
}

// ==========================================================================
// Selector de Fondos de Pantalla
// ==========================================================================
function setWallpaper(url) {
  changeWallpaper(url, null);
}

function changeWallpaper(url, miniaturaClickeada) {
  if (!url) return;

  // Aplicar variable CSS y elemento de fondo directo
  document.documentElement.style.setProperty("--bg-wallpaper", `url('${url}')`);
  const elementoFondo = document.querySelector(".wallpaper");
  if (elementoFondo) {
    elementoFondo.style.backgroundImage = `url('${url}')`;
  }

  // Guardar preferencia en localStorage
  try {
    localStorage.setItem("hubpac-wallpaper", url);
  } catch (_) {}

  // Actualizar indicador visual en las miniaturas
  document.querySelectorAll(".wallpaper-thumb").forEach((miniatura) => {
    miniatura.classList.remove("active");
  });
  if (miniaturaClickeada) {
    miniaturaClickeada.classList.add("active");
  }
}

// ==========================================================================
// Ayudantes de Copia al Portapapeles
// ==========================================================================
function copyText(texto, boton) {
  const notificarExito = () => {
    const htmlOriginal = boton.innerHTML;
    boton.innerHTML =
      '<i class="fa-solid fa-check text-success me-1"></i> ¡Copiado!';
    boton.classList.add("btn-success-subtle");

    setTimeout(() => {
      boton.innerHTML = htmlOriginal;
      boton.classList.remove("btn-success-subtle");
    }, 2200);
  };

  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard
      .writeText(texto)
      .then(notificarExito)
      .catch(() => {
        copiarMetodoAntiguo(texto);
        notificarExito();
      });
  } else {
    copiarMetodoAntiguo(texto);
    notificarExito();
  }
}

// Alias para compatibilidad con el botón de IP de Minecraft
function copyIp(ip, boton) {
  copyText(ip, boton);
}

function copiarMetodoAntiguo(texto) {
  const inputTemporal = document.createElement("textarea");
  inputTemporal.value = texto;
  inputTemporal.style.position = "fixed";
  inputTemporal.style.left = "-9999px";
  document.body.appendChild(inputTemporal);
  inputTemporal.focus();
  inputTemporal.select();
  try {
    document.execCommand("copy");
  } catch (_) {}
  document.body.removeChild(inputTemporal);
}

// ==========================================================================
// Selector de Asunto Rápido
// ==========================================================================
function setAsunto(valor) {
  const inputAsunto = document.getElementById("contact-asunto");
  const inputSubject = document.getElementById("contact-subject");
  if (inputAsunto) inputAsunto.value = valor;
  if (inputSubject) inputSubject.value = valor;
}

// ==========================================================================
// Selector de Asunto Rápido
// ==========================================================================
function setAsunto(valor) {
  const inputSubject = document.getElementById("contact-subject");
  if (inputSubject) inputSubject.value = valor;
}

// ==========================================================================
// Controlador del Formulario de Contacto
// ==========================================================================
const formularioContacto =
  document.getElementById("contact-form") ||
  document.querySelector("#window-contact form");
const alertaContacto = document.getElementById("contact-alert");

function mostrarAlertaContacto(mensaje, tipo = "success") {
  if (!alertaContacto) return;
  alertaContacto.className = `alert alert-${tipo} mb-3 py-2 px-3 small rounded-3`;
  alertaContacto.innerHTML = mensaje;
  alertaContacto.classList.remove("d-none");
}

function ocultarAlertaContacto() {
  if (alertaContacto) {
    alertaContacto.classList.add("d-none");
  }
}

if (formularioContacto) {
  formularioContacto.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    ocultarAlertaContacto();

    const boton =
      document.getElementById("contact-submit-btn") ||
      formularioContacto.querySelector('button[type="submit"]');
    const textoBoton = document.getElementById("contact-btn-text");
    const htmlOriginalBoton = boton.innerHTML;

    // Estado visual de carga
    boton.disabled = true;
    if (textoBoton) {
      textoBoton.innerText = "Enviando mensaje...";
    } else {
      boton.innerHTML =
        '<i class="fa-solid fa-spinner fa-spin me-2"></i> Enviando...';
    }

    const datosFormulario = new FormData(formularioContacto);

    // Obtener el valor del Asunto según la documentación oficial de Formspree (name="subject") y la plantilla
    const campoAsunto =
      document.getElementById("contact-asunto") ||
      formularioContacto.querySelector('[name="asunto"]') ||
      formularioContacto.querySelector('[name="subject"]');

    const valorAsunto = campoAsunto?.value?.trim() || "Consulta General";

    // Enviar 'subject' (oficial Formspree) y 'asunto' / 'Asunto' (para plantillas y webhooks en español)
    datosFormulario.set("subject", valorAsunto);
    datosFormulario.set("Subject", valorAsunto);
    datosFormulario.set("asunto", valorAsunto);
    datosFormulario.set("Asunto", valorAsunto);

    // Eliminar _subject legacy para evitar conflictos con la directiva oficial de Formspree
    datosFormulario.delete("_subject");

    try {
      const respuesta = await fetch(formularioContacto.action, {
        method: "POST",
        body: datosFormulario,
        headers: {
          Accept: "application/json",
        },
      });

      if (respuesta.ok) {
        // Envío exitoso por AJAX
        if (textoBoton) textoBoton.innerText = "¡Mensaje Enviado!";
        boton.classList.replace("btn-primary", "btn-success");
        mostrarAlertaContacto(
          '<i class="fa-solid fa-circle-check me-2"></i>¡Mensaje enviado con éxito! Te responderé lo antes posible.',
          "success",
        );
        formularioContacto.reset();

        setTimeout(() => {
          boton.innerHTML = htmlOriginalBoton;
          boton.classList.replace("btn-success", "btn-primary");
          boton.disabled = false;
          ocultarAlertaContacto();
          closeWindow("contact");
        }, 3000);
      } else {
        let datosError = {};
        try {
          datosError = await respuesta.json();
        } catch (_) {}

        const mensajeError = (datosError.error || "").toLowerCase();

        // Si Formspree bloquea el envío AJAX por verificación reCAPTCHA
        if (
          respuesta.status === 403 ||
          mensajeError.includes("recaptcha") ||
          mensajeError.includes("custom key")
        ) {
          mostrarAlertaContacto(
            '<i class="fa-solid fa-shield-halved me-2"></i>Formspree requiere verificación anti-spam. Redirigiendo para confirmar el envío...',
            "warning",
          );

          // Envío nativo automático para resolver el captcha en Formspree sin perder los datos
          setTimeout(() => {
            formularioContacto.submit();
          }, 1400);
          return;
        }

        throw new Error(datosError.error || `Error ${respuesta.status}`);
      }
    } catch (error) {
      console.error("Error al enviar el formulario:", error);
      mostrarAlertaContacto(
        '<i class="fa-solid fa-triangle-exclamation me-2"></i>No se pudo enviar el mensaje directamente. Puedes intentarlo de nuevo.',
        "danger",
      );

      if (textoBoton) textoBoton.innerText = "Error al enviar";
      boton.classList.replace("btn-primary", "btn-danger");

      setTimeout(() => {
        boton.innerHTML = htmlOriginalBoton;
        boton.classList.replace("btn-danger", "btn-primary");
        boton.disabled = false;
      }, 3000);
    }
  });
}
