// ============================================
// ÁRBOL DE RECUERDOS NAVIDEÑOS - v3 (Shadow DOM)
// ============================================

(function () {
    'use strict';

    // ---- Estado ----
    const state = {
        username: null,
        allMemories: [],
        giftMessage: '',
        isAstroMode: false,
        snowSpeed: 50,
        visitedOrnaments: 0,
        giftOpened: false,
        totalItems: 11
    };

    // ---- Refs (se llenan dentro del shadow root) ----
    let dom = {};
    let shadowRootRef = null;

    const ORNAMENT_COLORS = [
        '#e74c3c', '#f1c40f', '#2ecc71', '#3498db', '#9b59b6',
        '#e67e22', '#1abc9c', '#e84393', '#ff7675', '#55efc4'
    ];

    const ORNAMENT_ZONES = [
        { x: 50, y: 18 }, { x: 38, y: 26 }, { x: 62, y: 26 },
        { x: 45, y: 34 }, { x: 55, y: 38 }, { x: 32, y: 44 },
        { x: 68, y: 46 }, { x: 42, y: 54 }, { x: 58, y: 58 },
        { x: 50, y: 66 }
    ];

    const LIGHT_POSITIONS = [
        { x: 50, y: 12 }, { x: 42, y: 20 }, { x: 58, y: 20 },
        { x: 35, y: 28 }, { x: 65, y: 28 },
        { x: 30, y: 36 }, { x: 70, y: 36 },
        { x: 38, y: 44 }, { x: 62, y: 44 },
        { x: 28, y: 52 }, { x: 72, y: 52 },
        { x: 40, y: 60 }, { x: 60, y: 60 },
        { x: 32, y: 68 }, { x: 68, y: 68 },
        { x: 45, y: 76 }, { x: 55, y: 76 },
        { x: 50, y: 84 }
    ];

    // ============================================
    // 1) OCULTAR INYECCIONES DE EXTENSIONES (Monica, etc.)
    // ============================================
 // ============================================
// 1) OCULTAR INYECCIONES DE EXTENSIONES (Monica, etc.)
// ============================================
function hideInjectedElements() {
    const selectors = [
        '#monica-content-root',
        '[id^="monica-"]',
        '[class*="monica-widget"]',
        '[class*="monica-content"]'
    ];
    selectors.forEach(sel => {
        try {
            document.querySelectorAll(sel).forEach(el => {
                // No tocar nada dentro de nuestro shadow host
                if (el.closest('.app-shadow-host')) return;
                // Ocultar de forma agresiva
                el.style.setProperty('display', 'none', 'important');
                el.style.setProperty('visibility', 'hidden', 'important');
                el.style.setProperty('pointer-events', 'none', 'important');
                el.style.setProperty('position', 'absolute', 'important');
                el.style.setProperty('left', '-9999px', 'important');
                el.style.setProperty('top', '-9999px', 'important');
                el.style.setProperty('width', '0', 'important');
                el.style.setProperty('height', '0', 'important');
                el.style.setProperty('overflow', 'hidden', 'important');
                el.style.setProperty('opacity', '0', 'important');
                el.style.setProperty('z-index', '-1', 'important');
            });
        } catch (e) { /* ignorar */ }
    });
}

function watchForInjections() {
    // 1) Ejecutar inmediatamente
    hideInjectedElements();

    // 2) MutationObserver sobre todo el documento
    const observer = new MutationObserver(() => {
        hideInjectedElements();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });

    // 3) Reintentos agresivos durante los primeros 10 segundos
    let attempts = 0;
    const interval = setInterval(() => {
        hideInjectedElements();
        attempts++;
        if (attempts >= 20) clearInterval(interval); // 20 * 500ms = 10s
    }, 500);

    // 4) También al cargar la ventana completa
    window.addEventListener('load', () => {
        hideInjectedElements();
        setTimeout(hideInjectedElements, 500);
        setTimeout(hideInjectedElements, 1500);
        setTimeout(hideInjectedElements, 3000);
    });

    // 5) También cuando la pestaña vuelve a estar visible
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) hideInjectedElements();
    });
}

    // ============================================
    // 2) CREAR SHADOW ROOT Y MOVER CONTENIDO
    // ============================================
    function setupShadowDom() {
        // Crear host
        const host = document.createElement('div');
        host.className = 'app-shadow-host';
        host.id = 'appShadowHost';
        host.style.cssText = 'position:relative;width:100%;min-height:100vh;';

        // Crear shadow root
        const shadow = host.attachShadow({ mode: 'open' });
        shadowRootRef = shadow;

        // Cargar style.css DENTRO del shadow root
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'style.css';
        shadow.appendChild(link);

        // Mover TODOS los hijos del body (excepto el propio host y scripts) al shadow
        const bodyChildren = Array.from(document.body.children);
        bodyChildren.forEach(child => {
            if (child === host) return;
            if (child.tagName === 'SCRIPT') return;         // no mover scripts
            if (child.id === 'monica-content-root') return; // no mover basura de Monica
            if (child.tagName === 'DIV' && child.className && child.className.includes('monica-widget')) return;
            // Mover al shadow
            shadow.appendChild(child);
        });

        // Insertar host en el body
        document.body.appendChild(host);

        // Aplicar fondo al body por si el shadow no cubre todo
        document.body.style.margin = '0';
        document.body.style.minHeight = '100vh';
    }

    // ============================================
    // 3) CACHEAR ELEMENTOS (buscar dentro del shadow)
    // ============================================
    function cacheDom() {
        const root = shadowRootRef || document;
        const $ = (id) => root.getElementById ? root.getElementById(id) : root.querySelector('#' + id);

        dom = {
            loginScreen: $('loginScreen'),
            mainScreen: $('mainScreen'),
            usernameInput: $('usernameInput'),
            loginBtn: $('loginBtn'),
            loginError: $('loginError'),
            welcomeMsg: $('welcomeMsg'),
            restartBtn: $('restartBtn'),
            exitBtn: $('exitBtn'),
            memoryModal: $('memoryModal'),
            memoryTitle: $('memoryTitle'),
            memoryText: $('memoryText'),
            closeMemoryBtn: $('closeMemoryBtn'),
            giftModal: $('giftModal'),
            giftMessage: $('giftMessage'),
            closeGiftBtn: $('closeGiftBtn'),
            completeModal: $('completeModal'),
            closeCompleteBtn: $('closeCompleteBtn'),
            ornamentsLayer: $('ornamentsLayer'),
            lightsLayer: $('lightsLayer'),
            astroModeBtn: $('astroModeBtn'),
            musicBtn: $('musicBtn'),
            bgMusic: $('bgMusic'),
            snowSpeed: $('snowSpeed'),
            snowCanvas: $('snowCanvas'),
            starsCanvas: $('starsCanvas'),
            treeContainer: $('treeContainer'),
            progressFill: $('progressFill'),
            progressText: $('progressText')
        };

        // Verificar faltantes
        const missing = [];
        Object.entries(dom).forEach(([k, v]) => { if (!v) missing.push(k); });
        if (missing.length) {
            console.error('❌ Elementos faltantes:', missing);
            return false;
        }
        return true;
    }

    // ============================================
    // 4) LISTENERS
    // ============================================
    function setupEventListeners() {
        dom.loginBtn.addEventListener('click', handleLogin);
        dom.usernameInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') handleLogin();
        });

        dom.restartBtn.addEventListener('click', handleRestart);
        dom.exitBtn.addEventListener('click', handleExit);

        dom.closeMemoryBtn.addEventListener('click', () => dom.memoryModal.classList.remove('active'));
        dom.closeGiftBtn.addEventListener('click', () => dom.giftModal.classList.remove('active'));
        dom.closeCompleteBtn.addEventListener('click', () => dom.completeModal.classList.remove('active'));

        dom.astroModeBtn.addEventListener('click', toggleAstroMode);
        dom.musicBtn.addEventListener('click', toggleMusic);

        dom.snowSpeed.addEventListener('input', (e) => {
            state.snowSpeed = parseInt(e.target.value);
        });

        [dom.memoryModal, dom.giftModal, dom.completeModal].forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) modal.classList.remove('active');
            });
        });

        // Reanudar música en primer clic del usuario
        const resumeAudio = () => {
            if (dom.bgMusic && dom.bgMusic.paused) playMusic();
            document.removeEventListener('click', resumeAudio);
            document.removeEventListener('touchstart', resumeAudio);
        };
        document.addEventListener('click', resumeAudio, { once: true });
        document.addEventListener('touchstart', resumeAudio, { once: true });
    }

    // ============================================
    // 5) LOGIN
    // ============================================
    async function handleLogin() {
        const name = dom.usernameInput.value.trim().toLowerCase();

        if (!name) {
            dom.loginError.textContent = 'Por favor, ingresa tu nombre.';
            return;
        }
        if (!/^[a-z0-9]+$/.test(name)) {
            dom.loginError.textContent = 'Solo letras y números (sin espacios ni acentos).';
            return;
        }

        dom.loginError.textContent = 'Cargando...';

        try {
            const response = await fetch(`recuerdos/${name}.txt`, { cache: 'no-store' });
            if (!response.ok) throw new Error('Archivo no encontrado (HTTP ' + response.status + ')');

            const text = await response.text();
            parseMemoriesFile(text);

            console.log(`📖 Usuario: ${name} | Recuerdos: ${state.allMemories.length}`);

            if (state.allMemories.length < 10) {
                dom.loginError.textContent = `Se necesitan al menos 10 recuerdos (tienes ${state.allMemories.length}).`;
                return;
            }

            state.username = name;
            dom.loginError.textContent = '';
            dom.welcomeMsg.textContent = `¡Hola, ${name.charAt(0).toUpperCase() + name.slice(1)}!`;

            dom.loginScreen.classList.remove('active');
            dom.mainScreen.classList.add('active');

            requestAnimationFrame(() => buildTree());
            playMusic();
        } catch (error) {
            console.error('Error de login:', error);
            dom.loginError.textContent = 'Usuario no encontrado. Verifica tu nombre.';
        }
    }

    function parseMemoriesFile(text) {
        const parts = text.split(/\n-{3,}\n/);
        const recuerdosBlock = parts[0] || '';
        state.giftMessage = (parts[1] || '').trim();

        state.allMemories = recuerdosBlock
            .split('\n')
            .map(l => l.trim())
            .filter(l => l.length > 0);

        if (!state.giftMessage) {
            state.giftMessage = '¡Que esta Navidad esté llena de amor, paz y momentos inolvidables junto a tus seres queridos! 🎄✨';
        }
    }

    // ============================================
    // 6) ÁRBOL
    // ============================================
    function buildTree() {
        resetTree();
        buildLights();
        placeGift();
        placeOrnaments();
        updateProgress();
        console.log('🌲 Árbol construido');
    }

    function resetTree() {
        dom.ornamentsLayer.innerHTML = '';
        dom.lightsLayer.innerHTML = '';
        state.visitedOrnaments = 0;
        state.giftOpened = false;
    }

    function buildLights() {
        const colors = ['#ff3333', '#33ff33', '#ffff33', '#33aaff', '#ff33ff', '#ff9933'];
        LIGHT_POSITIONS.forEach((pos, i) => {
            const bulb = document.createElement('div');
            bulb.className = 'light-bulb';
            bulb.style.left = `${pos.x}%`;
            bulb.style.top = `${pos.y}%`;
            bulb.style.color = colors[i % colors.length];
            bulb.style.backgroundColor = colors[i % colors.length];
            bulb.style.animationDelay = `${(i * 0.15) % 1.5}s`;
            dom.lightsLayer.appendChild(bulb);
        });
    }

    function placeGift() {
        const gift = document.createElement('div');
        gift.className = 'gift-box';
        gift.id = 'giftBox';
        gift.innerHTML = `
            <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                <rect x="15" y="45" width="70" height="50" rx="4" fill="#c0392b" stroke="#8b0000" stroke-width="2"/>
                <rect x="10" y="35" width="80" height="15" rx="3" fill="#e74c3c" stroke="#8b0000" stroke-width="2"/>
                <rect x="45" y="20" width="10" height="75" fill="#f1c40f" stroke="#b8860b" stroke-width="1"/>
                <rect x="10" y="55" width="80" height="8" fill="#f1c40f" stroke="#b8860b" stroke-width="1"/>
                <ellipse cx="35" cy="22" rx="14" ry="9" fill="#f1c40f" stroke="#b8860b" stroke-width="1.5"/>
                <ellipse cx="65" cy="22" rx="14" ry="9" fill="#f1c40f" stroke="#b8860b" stroke-width="1.5"/>
                <circle cx="50" cy="24" r="6" fill="#f39c12" stroke="#b8860b" stroke-width="1.5"/>
            </svg>
        `;
        gift.style.left = '50%';
        gift.style.top = '88%';
        gift.addEventListener('click', openGift);
        dom.ornamentsLayer.appendChild(gift);
    }

    function placeOrnaments() {
        const zones = [...ORNAMENT_ZONES];
        const memories = [...state.allMemories].sort(() => Math.random() - 0.5).slice(0, 10);
        const colors = [...ORNAMENT_COLORS].sort(() => Math.random() - 0.5);

        zones.forEach((zone, i) => {
            const ornament = document.createElement('div');
            ornament.className = 'ornament';
            ornament.style.left = `${zone.x}%`;
            ornament.style.top = `${zone.y}%`;
            ornament.style.backgroundColor = colors[i % colors.length];
            ornament.textContent = (i + 1).toString();
            ornament.addEventListener('click', (e) => {
                e.stopPropagation();
                openMemory(ornament, memories[i]);
            });
            dom.ornamentsLayer.appendChild(ornament);
        });
    }

    // ============================================
    // 7) MODALES
    // ============================================
    function openMemory(ornamentEl, memoryText) {
        if (!ornamentEl.classList.contains('visited')) {
            ornamentEl.classList.add('visited');
            state.visitedOrnaments++;
            updateProgress();
            playDing(880);
            checkCompletion();
        } else {
            playDing(660);
        }
        dom.memoryTitle.textContent = '🎄 Recuerdo';
        dom.memoryText.textContent = memoryText;
        dom.memoryModal.classList.add('active');
    }

    function openGift() {
        if (!state.giftOpened) {
            state.giftOpened = true;
            const giftEl = (shadowRootRef || document).getElementById('giftBox');
            if (giftEl) giftEl.classList.add('opened');
            updateProgress();
            playJingle();
            checkCompletion();
        } else {
            playDing(660);
        }
        dom.giftMessage.textContent = state.giftMessage;
        dom.giftModal.classList.add('active');
    }

    function checkCompletion() {
        if (state.visitedOrnaments >= 10 && state.giftOpened) {
            setTimeout(() => {
                dom.completeModal.classList.add('active');
                playVictory();
            }, 600);
        }
    }

    function updateProgress() {
        const done = state.visitedOrnaments + (state.giftOpened ? 1 : 0);
        const pct = (done / state.totalItems) * 100;
        dom.progressFill.style.width = `${pct}%`;
        dom.progressText.textContent = `${done} / ${state.totalItems}`;
    }

    // ============================================
    // 8) ACCIONES
    // ============================================
    function handleRestart() { buildTree(); }

    function handleExit() {
        stopMusic();
        state.username = null;
        state.allMemories = [];
        state.giftMessage = '';
        resetTree();
        dom.usernameInput.value = '';
        dom.loginError.textContent = '';
        dom.mainScreen.classList.remove('active');
        dom.loginScreen.classList.add('active');
        dom.memoryModal.classList.remove('active');
        dom.giftModal.classList.remove('active');
        dom.completeModal.classList.remove('active');
    }

    // ============================================
    // 9) MODO ASTRONOMÍA
    // ============================================
function toggleAstroMode() {
    state.isAstroMode = !state.isAstroMode;
    document.body.classList.toggle('astro-mode', state.isAstroMode);
    const host = document.getElementById('appShadowHost');
    if (host) host.classList.toggle('astro-mode', state.isAstroMode);
    // También aplicar al shadow root si existe (para selectores dentro del shadow)
    if (shadowRootRef && shadowRootRef.host) {
        shadowRootRef.host.classList.toggle('astro-mode', state.isAstroMode);
    }

    dom.astroModeBtn.textContent = state.isAstroMode ? '☀️' : '🌙';
    dom.astroModeBtn.title = state.isAstroMode ? 'Modo Día' : 'Modo Astronomía (Oscuro)';
}

    // ============================================
    // 10) MÚSICA
    // ============================================
    function playMusic() {
        if (!dom.bgMusic) return;
        dom.bgMusic.volume = 0.4;
        const p = dom.bgMusic.play();
        if (p && p.then) {
            p.then(() => {
                dom.musicBtn.textContent = '🔊';
                dom.musicBtn.title = 'Silenciar música';
            }).catch((err) => {
                console.warn('Música no iniciada:', err.message);
                dom.musicBtn.textContent = '🔇';
                dom.musicBtn.title = 'Reproducir música';
            });
        }
    }
    function toggleMusic() {
        if (!dom.bgMusic) return;
        if (dom.bgMusic.paused) playMusic(); else stopMusic();
    }
    function stopMusic() {
        if (!dom.bgMusic) return;
        dom.bgMusic.pause();
        dom.musicBtn.textContent = '🔇';
        dom.musicBtn.title = 'Reproducir música';
    }

    // ============================================
    // 11) SONIDOS
    // ============================================
    let audioCtx = null;
    function getAudioCtx() {
        if (!audioCtx) {
            try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); }
            catch (e) { return null; }
        }
        if (audioCtx.state === 'suspended') audioCtx.resume();
        return audioCtx;
    }
    function playTone(freq, duration = 0.2, type = 'sine', gainVal = 0.15) {
        const ctx = getAudioCtx();
        if (!ctx) return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setValueAtTime(gainVal, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + duration);
    }
    function playDing(freq = 880) {
        playTone(freq, 0.25, 'sine', 0.15);
        setTimeout(() => playTone(freq * 1.5, 0.2, 'sine', 0.1), 40);
    }
    function playJingle() {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
            setTimeout(() => playTone(f, 0.3, 'triangle', 0.15), i * 90);
        });
    }
    function playVictory() {
        [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((f, i) => {
            setTimeout(() => playTone(f, 0.35, 'triangle', 0.18), i * 130);
        });
    }

    // ============================================
    // 12) NIEVE
    // ============================================
    let snowflakes = [];
    function initSnow() {
        const canvas = dom.snowCanvas;
        const ctx = canvas.getContext('2d');

        function resize() {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            createFlakes();
        }
        function createFlakes() {
            const count = Math.floor((canvas.width * canvas.height) / 15000);
            snowflakes = [];
            for (let i = 0; i < count; i++) {
                snowflakes.push({
                    x: Math.random() * canvas.width,
                    y: Math.random() * canvas.height,
                    radius: Math.random() * 3 + 1,
                    opacity: Math.random() * 0.6 + 0.4,
                    speedX: (Math.random() - 0.5) * 0.5,
                    speedY: Math.random() * 0.5 + 0.3
                });
            }
        }
        resize();
        window.addEventListener('resize', resize);

        function animate() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            const speedFactor = state.snowSpeed / 50;
            const isAstro = document.body.classList.contains('astro-mode');
            snowflakes.forEach(f => {
                ctx.beginPath();
                ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
                ctx.fillStyle = isAstro
                    ? `rgba(255, 60, 60, ${f.opacity})`
                    : `rgba(255, 255, 255, ${f.opacity})`;
                ctx.fill();
                f.y += f.speedY * speedFactor;
                f.x += f.speedX * speedFactor + Math.sin(f.y / 50) * 0.3;
                if (f.y > canvas.height) { f.y = -10; f.x = Math.random() * canvas.width; }
                if (f.x > canvas.width) f.x = 0;
                if (f.x < 0) f.x = canvas.width;
            });
            requestAnimationFrame(animate);
        }
        animate();
    }

    // ============================================
    // 13) ESTRELLAS
    // ============================================
    function initStars() {
        const canvas = dom.starsCanvas;
        const ctx = canvas.getContext('2d');
        let stars = [];
        let shootingStars = [];

        function resize() {
            const rect = canvas.parentElement.getBoundingClientRect();
            canvas.width = rect.width || 400;
            canvas.height = rect.height || 500;
            stars = [];
            const count = Math.floor((canvas.width * canvas.height) / 8000);
            for (let i = 0; i < count; i++) {
                stars.push({
                    x: Math.random() * canvas.width,
                    y: Math.random() * canvas.height,
                    r: Math.random() * 1.5 + 0.3,
                    phase: Math.random() * Math.PI * 2,
                    speed: Math.random() * 0.03 + 0.01
                });
            }
        }

        function spawnShootingStar() {
            shootingStars.push({
                x: Math.random() * canvas.width * 0.8,
                y: Math.random() * canvas.height * 0.3,
                vx: Math.random() * 4 + 3,
                vy: Math.random() * 2 + 1,
                life: 1,
                length: Math.random() * 40 + 30
            });
        }

        function animate() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            const isAstro = document.body.classList.contains('astro-mode');
            const t = Date.now() / 1000;

            stars.forEach(s => {
                const alpha = 0.3 + 0.7 * Math.abs(Math.sin(t * s.speed + s.phase));
                ctx.beginPath();
                ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
                ctx.fillStyle = isAstro
                    ? `rgba(255, 80, 80, ${alpha})`
                    : `rgba(255, 255, 220, ${alpha})`;
                ctx.fill();
            });

            shootingStars.forEach((s, idx) => {
                const grad = ctx.createLinearGradient(
                    s.x, s.y, s.x - s.length, s.y - s.length * (s.vy / s.vx)
                );
                grad.addColorStop(0, isAstro ? `rgba(255,100,100,${s.life})` : `rgba(255,255,255,${s.life})`);
                grad.addColorStop(1, 'rgba(255,255,255,0)');
                ctx.strokeStyle = grad;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(s.x, s.y);
                ctx.lineTo(s.x - s.length, s.y - s.length * (s.vy / s.vx));
                ctx.stroke();
                s.x += s.vx;
                s.y += s.vy;
                s.life -= 0.012;
                if (s.life <= 0 || s.x > canvas.width + 50 || s.y > canvas.height + 50) {
                    shootingStars.splice(idx, 1);
                }
            });
            requestAnimationFrame(animate);
        }

        if (window.ResizeObserver) {
            const ro = new ResizeObserver(() => resize());
            ro.observe(canvas.parentElement);
        }
        resize();
        animate();

        setInterval(() => {
            if (shootingStars.length < 2 && Math.random() < 0.6) spawnShootingStar();
        }, 2500);
    }

    // ============================================
    // 14) ARRANQUE
    // ============================================
    function init() {
        console.log('🚀 init() arrancando');

        // Ocultar inyecciones de Monica/extensiones
        watchForInjections();

        // Crear Shadow DOM y mover contenido
        try {
            setupShadowDom();
            console.log('🛡️ Shadow DOM creado');
        } catch (e) {
            console.error('❌ Error creando Shadow DOM, usando fallback:', e);
            shadowRootRef = null;
        }

        // Cachear elementos (dentro del shadow o del document si falló)
        if (!cacheDom()) return;

        setupEventListeners();
        initSnow();
        initStars();
        console.log('✅ App inicializada correctamente');
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }


// Detectar Monica y avisar
setTimeout(() => {
    const monica = document.getElementById('monica-content-root');
    if (monica && monica.offsetParent !== null) {
        // Todavía visible → avisar
        const warning = document.createElement('div');
        warning.style.cssText = `
            position: fixed; top: 0; left: 0; right: 0;
            background: #c0392b; color: white; padding: 12px;
            text-align: center; z-index: 99999; font-family: sans-serif;
            font-size: 14px;
        `;
        warning.textContent = '⚠️ Detectamos una extensión del navegador (Monica AI) que puede interferir. Desactívala para esta página o usa modo incógnito.';
        document.body.appendChild(warning);
    }
}, 3000);

})();