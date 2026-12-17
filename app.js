const CONFIG = {
    API_PROXY_URL: 'https://proxyguard.azurewebsites.net/api/ravens-proxy'
};

const STORAGE_KEYS = {
    RUTA: 'ravensRuta_v1',
    USER: 'ravensGuardUser_v1'
};


const CATALOGO_RUTA = {
    "5A:94:07:BC:07:41:89": { orden: 1, nombre: "Caseta (INICIO DE RECORRIDO GENERAL)" },
    "5A:F4:7E:C2:07:41:89": { orden: 2, nombre: "Estacionamiento 6-15" },
    "5A:D4:D0:C2:07:41:89": { orden: 3, nombre: "Estacionamiento 1-6" },
    "5A:34:C6:BF:07:41:89": { orden: 4, nombre: "Entrada vehicular 16-24" },
    "5A:C4:D0:C2:07:41:89": { orden: 5, nombre: "Salón de jovenes" },
    "5A:B4:88:C5:07:41:89": { orden: 6, nombre: "Comedor" },
    "5A:E4:7E:C2:07:41:89": { orden: 7, nombre: "Sala de juegos" },
    "5A:24:85:BC:07:41:89": { orden: 8, nombre: "Buzonera" },
    "5A:A4:07:BC:07:41:89": { orden: 9, nombre: "Azotea A-B" },
    "5A:B4:37:B9:07:41:89": { orden: 10, nombre: "Azotea C" },
    "5A:34:55:BF:07:41:89": { orden: 11, nombre: "Azotea D-E" },
    "5A:24:C6:BF:07:41:89": { orden: 12, nombre: "Lobby torre E" },
    "5A:A4:88:C5:07:41:89": { orden: 13, nombre: "Lobby torre A" },
    "5A:B4:D0:C2:07:41:89": { orden: 14, nombre: "Asadores" },
    "5A:D4:7E:C2:07:41:89": { orden: 15, nombre: "Alberca" },
    "5A:14:C6:BF:07:41:89": { orden: 16, nombre: "GYM" },
    "5A:A4:37:B9:07:41:89": { orden: 17, nombre: "Salon de eventos" },
    "5A:A4:D0:C2:07:41:89": { orden: 18, nombre: "Cancha de raquetbol" },
    "5A:04:C6:BF:07:41:89": { orden: 19, nombre: "Sotano E5" },
    "5A:44:55:BF:07:41:89": { orden: 20, nombre: "Sotano E4" },
    "5A:34:85:BC:07:41:89": { orden: 21, nombre: "Caseta (FIN DE RECORRIDO GENERAL)" }
};

const TOTAL_PASOS = Object.keys(CATALOGO_RUTA).length;

const STATE = {
    session: {
        isLoggedIn: false,
        condominioId: null,
        usuario: null
    },
    ruta: {
        enCurso: false,
        pasoActual: 1
    },
    isScanning: false,
    isProcessing: false,
    ndefReader: null,
    abortController: null
};


const SCREENS = {
    'LOGIN': `
        <div class="login-screen">
            <div class="login-box">
                <div style="text-align:center; margin-bottom:40px;">
                    <img src="icons/logo.png" alt="Logo" style="width: 120px; height: auto; margin-bottom: 15px;">
                    <h1 style="color:white; font-size:1.6rem; margin:0;">RAVENS ACCESS SAN ISIDRO</h1>
                    <p style="color:#666; font-size:0.8rem;">Control de Rondines NFC</p>
                </div>
                <div class="input-group">
                    <label>Usuario</label>
                    <input type="text" id="login-user" class="form-input" placeholder="Guardia">
                </div>
                <div class="input-group">
                    <label>Contraseña</label>
                    <input type="password" id="login-pass" class="form-input" placeholder="••••••">
                </div>
                <button class="btn-primary" onclick="doLogin()">INGRESAR</button>
                <p id="login-error" style="color:#ef4444; text-align:center; margin-top:20px; display:none;"></p>
            </div>
        </div>
    `,

    'MAIN': `
        <div class="main-screen">
            <header class="header-app">
                <div class="header-logo-text">
                    RONDINES
                </div>
                <div onclick="doLogout()" style="cursor:pointer; color:#ef4444;" title="Cerrar sesión">
                    <i class="fas fa-sign-out-alt fa-lg"></i>
                </div>
            </header>
            
            <div class="scan-container">
                <div style="background: rgba(0,0,0,0.2); padding: 15px; border-radius: 10px; margin-bottom: 25px; text-align: center;">
                    <div id="route-info" style="color: #facc15; font-size: 1rem; font-weight: bold; margin-bottom: 15px;">
                        Presiona iniciar para comenzar el recorrido.
                    </div>
                    
                    <div id="botones-inicio" style="display: flex; justify-content: center;">
                        <button class="btn-primary" onclick="iniciarRecorrido()" style="padding: 10px; font-size: 0.95rem; width: 100%;">
                            INICIAR RECORRIDO
                        </button>
                    </div>

                    <div id="btn-cancelar-container" style="display: none;">
                        <button class="btn-primary" onclick="cancelarRecorrido()" style="padding: 10px; font-size: 0.9rem; background: #ef4444; width: 100%;">
                            CANCELAR RECORRIDO
                        </button>
                    </div>
                </div>

                <div id="status-text" style="color:white; margin-bottom:30px; font-size:1.2rem; font-weight:bold;">Listo para escanear</div>
                
                <div id="nfc-btn" class="nfc-button" onclick="toggleNFCScan()">
                    <i class="fas fa-wifi"></i>
                    <span id="btn-text">ESCANEAR</span>
                </div>

                <div class="info-text">
                    Acerca el dispositivo al punto de control NFC.
                    Asegúrate de seguir el orden exacto de la ruta.
                </div>
            </div>
        </div>
    `
};


function navigate(screenName) {
    const viewport = document.getElementById('viewport');
    if (viewport) {
        viewport.innerHTML = SCREENS[screenName];
        if (screenName === 'MAIN') {
            actualizarUIRuta();
        }
    }
}

function getNombrePaso(ordenBuscado) {
    for (const key in CATALOGO_RUTA) {
        if (CATALOGO_RUTA[key].orden === ordenBuscado) {
            return CATALOGO_RUTA[key].nombre;
        }
    }
    return "Punto Desconocido";
}

function encontrarTagEnCatalogo(serialLeido) {
    if (!serialLeido) return null;

    const leidoLimpio = serialLeido.trim().toUpperCase();

    for (const key in CATALOGO_RUTA) {
        const keyLimpia = key.trim().toUpperCase();
        if (keyLimpia === leidoLimpio) {
            return CATALOGO_RUTA[key];
        }
    }
    return null;
}

function cargarEstadoRuta() {
    const guardado = localStorage.getItem(STORAGE_KEYS.RUTA);
    if (guardado) {
        STATE.ruta = JSON.parse(guardado);
    }
}

function guardarEstadoRuta() {
    localStorage.setItem(STORAGE_KEYS.RUTA, JSON.stringify(STATE.ruta));
}

function actualizarUIRuta() {
    const info = document.getElementById('route-info');
    const boxBotonesInicio = document.getElementById('botones-inicio');
    const boxBtnCancelar = document.getElementById('btn-cancelar-container');

    if (!info || !boxBotonesInicio || !boxBtnCancelar) return;

    if (STATE.ruta.enCurso) {
        const nombreEsperado = getNombrePaso(STATE.ruta.pasoActual);

        info.innerHTML = `Paso ${STATE.ruta.pasoActual} de ${TOTAL_PASOS}<br><span style="color:white; font-size:0.9rem;">Dirígete a: ${nombreEsperado}</span>`;

        boxBotonesInicio.style.display = 'none';
        boxBtnCancelar.style.display = 'block';
    } else {
        info.innerHTML = "Presiona iniciar para comenzar el recorrido.";
        boxBotonesInicio.style.display = 'flex';
        boxBtnCancelar.style.display = 'none';
    }
}

function iniciarRecorrido() {
    if (!STATE.ruta.enCurso) {
        STATE.ruta.enCurso = true;
        STATE.ruta.pasoActual = 1;

        guardarEstadoRuta();
        actualizarUIRuta();

        showModal('success', "Recorrido iniciado. Dirígete a escanear el Paso 1.");
    }
}

function cancelarRecorrido() {
    if (confirm("¿Seguro que deseas cancelar el recorrido actual? Tendrás que empezar desde el paso 1.")) {
        STATE.ruta.enCurso = false;
        STATE.ruta.pasoActual = 1;
        guardarEstadoRuta();
        actualizarUIRuta();
    }
}


async function doLogin() {
    const user = document.getElementById('login-user').value.trim();
    const pass = document.getElementById('login-pass').value;
    const errorMsg = document.getElementById('login-error');

    if (!user || !pass) return;

    if (!navigator.onLine) {
        errorMsg.innerText = "Necesitas conexión a internet para iniciar sesión.";
        errorMsg.style.display = "block";
        return;
    }

    const btn = document.querySelector('.btn-primary');
    btn.innerText = "Verificando...";
    btn.disabled = true;

    try {
        const response = await fetch(CONFIG.API_PROXY_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'login', username: user, password: pass })
        });

        const data = await response.json();

        if (response.ok && data.success) {
            const condId = data.condominioId || data.condominio || (data.data && data.data.condominio) || "NO_ID";

            STATE.session = {
                isLoggedIn: true,
                condominioId: condId,
                usuario: user
            };

            localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(STATE.session));
            cargarEstadoRuta();
            navigate('MAIN');
        } else {
            throw new Error(data.message || "Credenciales incorrectas.");
        }
    } catch (error) {
        errorMsg.innerText = error.message;
        errorMsg.style.display = "block";
        btn.innerText = "INGRESAR";
        btn.disabled = false;
    }
}

function doLogout() {
    localStorage.removeItem(STORAGE_KEYS.USER);
    STATE.session = { isLoggedIn: false, condominioId: null, usuario: null };
    navigate('LOGIN');
}

function checkSession() {
    try {
        const saved = localStorage.getItem(STORAGE_KEYS.USER);
        if (saved) {
            const parsedData = JSON.parse(saved);

            if (parsedData && parsedData.isLoggedIn === true && parsedData.usuario) {
                STATE.session = parsedData;
                cargarEstadoRuta();
                navigate('MAIN');
                return;
            }
        }
    } catch (e) {
        console.error("Error al recuperar la sesión local:", e);
    }

    navigate('LOGIN');
}


async function toggleNFCScan() {
    const btn = document.getElementById('nfc-btn');
    const statusTxt = document.getElementById('status-text');
    const btnTxt = document.getElementById('btn-text');

    if (STATE.isScanning || STATE.isProcessing) return;

    if (!STATE.ruta.enCurso) {
        alert("Debes iniciar el recorrido antes de escanear.");
        return;
    }

    if (!('NDEFReader' in window)) {
        alert("Tu dispositivo no soporta lectura NFC web. Usa Chrome en Android.");
        return;
    }

    try {
        STATE.abortController = new AbortController();
        STATE.ndefReader = new NDEFReader();

        await STATE.ndefReader.scan({ signal: STATE.abortController.signal });

        STATE.isScanning = true;
        btn.classList.add('scanning');
        statusTxt.innerText = "Acerca el TAG ahora...";
        btnTxt.innerText = "LEYENDO...";

        STATE.ndefReader.onreading = event => {
            handleNFCReading(event);
        };

        STATE.ndefReader.onreadingerror = () => {
            if (STATE.isProcessing) return;
            STATE.isProcessing = true;
            showModal('error', "Error al leer etiqueta. Intenta de nuevo.");
            resetScanUI();
        };

    } catch (error) {
        console.error(error);
        alert("Error al iniciar NFC: " + error);
        resetScanUI();
    }
}

function resetScanUI() {
    STATE.isScanning = false;
    const btn = document.getElementById('nfc-btn');
    const statusTxt = document.getElementById('status-text');
    const btnTxt = document.getElementById('btn-text');

    if (btn) {
        btn.classList.remove('scanning');
        statusTxt.innerText = "Listo para escanear";
        btnTxt.innerText = "ESCANEAR";
    }
}

async function handleNFCReading(event) {
    if (STATE.isProcessing) return;

    STATE.isProcessing = true;

    if (STATE.abortController) {
        STATE.abortController.abort();
    }

    const serialNumber = event.serialNumber;

    if (!serialNumber) {
        showModal('error', "Lectura vacía");
        resetScanUI();
        return;
    }

    resetScanUI();

    const tagInfo = encontrarTagEnCatalogo(serialNumber);

    if (!tagInfo) {
        console.log("Leído por la antena:", serialNumber);
        showModal('error', "Tag no reconocido en la ruta.");
        return;
    }

    if (tagInfo.orden !== STATE.ruta.pasoActual) {
        const nombreEsperado = getNombrePaso(STATE.ruta.pasoActual);
        showModal('error', `¡Punto Incorrecto! Estás en '${tagInfo.nombre}'. Te toca ir a: '${nombreEsperado}' (Paso ${STATE.ruta.pasoActual})`);
        return;
    }

    // Determinar Tipo de Marca
    let tipoMarca = "Rondín";
    if (STATE.ruta.pasoActual === 1) tipoMarca = "Inicio";
    if (STATE.ruta.pasoActual === TOTAL_PASOS) tipoMarca = "Fin";

    // Enviar a Azure solo si es Inicio o Fin
    if (tipoMarca === "Inicio" || tipoMarca === "Fin") {
        const enviadoCorrectamente = await registerPositionInDB(serialNumber, tipoMarca);

        if (!enviadoCorrectamente) {
            return;
        }
    } else {
        showModal('success', `Punto ${STATE.ruta.pasoActual} validado: ${tagInfo.nombre}`);
    }

    if (STATE.ruta.pasoActual === TOTAL_PASOS) {
        STATE.ruta.enCurso = false;
        STATE.ruta.pasoActual = 1;

        setTimeout(() => {
            showModal('success', "¡RECORRIDO COMPLETADO CON ÉXITO!");
        }, 1200);
    } else {
        STATE.ruta.pasoActual++;
    }

    guardarEstadoRuta();
    actualizarUIRuta();
}


async function registerPositionInDB(tagId, tipoMarca) {
    if (!navigator.onLine) {
        showModal('error', `No tienes conexión a internet. El aviso de ${tipoMarca} no se puede registrar. Conéctate y vuelve a escanear.`);
        return false;
    }

    showModal('loading', `Procesando aviso de ${tipoMarca}...`);

    const payload = {
        action: 'submit_form',
        formulario: 'RONDINES_V2',
        condominio: STATE.session.condominioId,
        usuario: STATE.session.usuario,
        data: {
            TagID: tagId,
            Guardia: STATE.session.usuario,
            Condominio: STATE.session.condominioId,
            Fecha: new Date().toISOString(),
            TipoMarca: tipoMarca,
            Ruta: 'GENERAL',
            Estatus: "Completado"
        }
    };

    try {
        const response = await fetch(CONFIG.API_PROXY_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (response.ok) {
            showModal('success', `Aviso de ${tipoMarca} registrado en línea correctamente.`);
            return true;
        } else {
            showModal('error', `Error del servidor. El aviso de ${tipoMarca} fue rechazado. Vuelve a intentar.`);
            return false;
        }
    } catch (error) {
        showModal('error', `Fallo de red. El aviso de ${tipoMarca} no pudo enviarse. Vuelve a intentar.`);
        return false;
    }
}


function showModal(type, text) {
    const modal = document.getElementById('status-modal');
    if (!modal) return;

    let content = '';

    if (type === 'loading') {
        content = `<div class="modal-content"><i class="fas fa-circle-notch fa-spin modal-icon" style="color:#2563eb"></i><p>${text}</p></div>`;
    } else if (type === 'success') {
        content = `<div class="modal-content"><i class="fas fa-check-circle modal-icon" style="color:#16a34a"></i><p>${text}</p><button class="btn-primary" onclick="closeModal()" style="margin-top:10px; background:#16a34a">OK</button></div>`;
    } else if (type === 'error') {
        content = `<div class="modal-content"><i class="fas fa-times-circle modal-icon" style="color:#ef4444"></i><p>${text}</p><button class="btn-primary" onclick="closeModal()" style="margin-top:10px;">Cerrar</button></div>`;
    }

    modal.innerHTML = content;
    modal.style.display = 'flex';
}

function closeModal() {
    const modal = document.getElementById('status-modal');
    if (modal) modal.style.display = 'none';
    STATE.isProcessing = false;
}


window.onload = () => {
    checkSession();
};
