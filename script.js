/* ════════════════════════════════════════════════════════════════
   PDF.js SETUP
   ════════════════════════════════════════════════════════════════ */

pdfjsLib.GlobalWorkerOptions.workerSrc =
    'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

/**
 * Attempt to render page 1 of a PDF into a <canvas> inside .cert-thumb.
 * If the PDF file is missing/inaccessible the fallback SVG stays visible.
 * @param {HTMLElement} thumbEl  - the .cert-thumb wrapper
 * @param {string}      pdfPath - relative path to the PDF
 */
async function renderThumb(thumbEl, pdfPath) {
    try {
        const pdf    = await pdfjsLib.getDocument(pdfPath).promise;
        const page   = await pdf.getPage(1);
        const scale  = 1.8;
        const vp     = page.getViewport({ scale });

        const canvas = document.createElement('canvas');
        canvas.width  = vp.width;
        canvas.height = vp.height;
        canvas.style.cssText = 'width:100%;height:100%;object-fit:contain;display:block;border-radius:8px;background:#fff;';

        await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;

        /* Success — swap out the fallback, show the canvas */
        const fallback = thumbEl.querySelector('.cert-thumb-fallback');
        if (fallback) fallback.style.display = 'none';
        thumbEl.appendChild(canvas);
    } catch (err) {
        /* PDF not found or can't be rendered — the fallback SVG stays visible */
        console.warn('PDF thumb render failed for', pdfPath, err.message);
    }
}

/**
 * Open the full-screen modal, rendering the PDF at high res inside it.
 * @param {string} pdfPath
 * @param {string} label
 */
async function openCertModal(pdfPath, label) {
    const overlay = document.getElementById('certModal');
    const inner   = document.getElementById('certModalInner');
    const labelEl = document.getElementById('certModalLabel');
    if (!overlay) return;

    labelEl.textContent = label;
    overlay.classList.add('open');
    inner.innerHTML = '<div class="modal-loading">Loading certificate…</div>';

    /* Image file? */
    if (/\.(png|jpe?g|gif|webp)$/i.test(pdfPath)) {
        inner.innerHTML = `<img src="${pdfPath}" alt="${label}"
            style="width:100%;height:100%;object-fit:contain;display:block;border-radius:12px;" />`;
        return;
    }

    /* PDF via PDF.js */
    const canvas = document.createElement('canvas');
    inner.innerHTML = '';
    inner.appendChild(canvas);

    try {
        const pdf  = await pdfjsLib.getDocument(pdfPath).promise;
        const page = await pdf.getPage(1);

        const desiredWidth = inner.clientWidth || 960;
        const baseVp = page.getViewport({ scale: 1 });
        const scale  = desiredWidth / baseVp.width;
        const vp     = page.getViewport({ scale });

        canvas.width  = vp.width;
        canvas.height = vp.height;
        canvas.style.cssText = 'width:100%;height:auto;display:block;border-radius:12px;';

        await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
    } catch (err) {
        console.warn('Modal PDF render failed:', err);
        inner.innerHTML = `
            <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;
                        height:100%;gap:1rem;color:var(--text2);font-family:var(--font-mono);font-size:0.85rem;
                        text-align:center;padding:2rem;">
                <svg width="56" height="56" viewBox="0 0 24 24" fill="none"
                     stroke="var(--cyan)" stroke-width="1.5">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                    <polyline points="14 2 14 8 20 8"/>
                    <path d="M9 15l2 2 4-4"/>
                </svg>
                <span style="color:#fff;font-size:1rem;">${label}</span>
                <span>PDF could not be rendered in the browser.<br>
                      Make sure <strong style="color:var(--cyan);">${pdfPath}</strong>
                      is in the same folder as index.html.</span>
                <a href="${pdfPath}" download
                   style="margin-top:0.5rem;color:var(--cyan);font-size:0.8rem;letter-spacing:1px;">
                   ⬇ Download PDF
                </a>
            </div>`;
    }
}

function closeCertModal() {
    const overlay = document.getElementById('certModal');
    const inner   = document.getElementById('certModalInner');
    if (!overlay) return;
    overlay.classList.remove('open');
    /* Small delay so the fade-out plays before nuking content */
    setTimeout(() => { inner.innerHTML = ''; }, 300);
}

/* Close when clicking the dark backdrop */
window.addEventListener('click', e => {
    if (e.target && e.target.id === 'certModal') closeCertModal();
});

/* ════════════════════════════════════════════════════════════════
   PARTICLES
   ════════════════════════════════════════════════════════════════ */
const particleCanvas = document.getElementById('particles');
const ctx            = particleCanvas.getContext('2d');
let W, H, particles  = [];

function resize() {
    W = particleCanvas.width  = window.innerWidth;
    H = particleCanvas.height = window.innerHeight;
}
resize();
window.addEventListener('resize', resize);

class Particle {
    constructor() { this.reset(); }
    reset() {
        this.x  = Math.random() * W;
        this.y  = Math.random() * H;
        this.vx = (Math.random() - 0.5) * 0.3;
        this.vy = (Math.random() - 0.5) * 0.3;
        this.r  = Math.random() * 1.2 + 0.2;
        this.a  = Math.random() * 0.5 + 0.1;
    }
    update() {
        this.x += this.vx; this.y += this.vy;
        if (this.x < 0 || this.x > W || this.y < 0 || this.y > H) this.reset();
    }
    draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${this.a * 0.4})`;
        ctx.fill();
    }
}
for (let i = 0; i < 90; i++) particles.push(new Particle());

function connectParticles() {
    for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
            const dx = particles[i].x - particles[j].x;
            const dy = particles[i].y - particles[j].y;
            const d  = Math.sqrt(dx * dx + dy * dy);
            if (d < 100) {
                ctx.beginPath();
                ctx.moveTo(particles[i].x, particles[i].y);
                ctx.lineTo(particles[j].x, particles[j].y);
                ctx.strokeStyle = `rgba(255, 255, 255, ${0.035 * (1 - d / 100)})`;
                ctx.lineWidth = 0.5;
                ctx.stroke();
            }
        }
    }
}
function animate() {
    ctx.clearRect(0, 0, W, H);
    particles.forEach(p => { p.update(); p.draw(); });
    connectParticles();
    requestAnimationFrame(animate);
}
animate();

/* ════════════════════════════════════════════════════════════════
   TYPED TEXT
   ════════════════════════════════════════════════════════════════ */
const phrases  = ['Data Science Engineer','AI/ML Developer','Local LLM Builder','Multimodal AI Enthusiast','Python Developer'];
let pi = 0, ci = 0, deleting = false;
const typedEl  = document.getElementById('typed-text');

function typeLoop() {
    const phrase = phrases[pi];
    if (!deleting) {
        typedEl.textContent = phrase.slice(0, ++ci);
        if (ci === phrase.length) { deleting = true; setTimeout(typeLoop, 1800); return; }
    } else {
        typedEl.textContent = phrase.slice(0, --ci);
        if (ci === 0) { deleting = false; pi = (pi + 1) % phrases.length; }
    }
    setTimeout(typeLoop, deleting ? 45 : 80);
}
typeLoop();

/* ════════════════════════════════════════════════════════════════
   SCROLL REVEAL
   ════════════════════════════════════════════════════════════════ */
const reveals  = document.querySelectorAll('.reveal');
const revealOb = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
}, { threshold: 0.1 });
reveals.forEach(r => revealOb.observe(r));

/* ════════════════════════════════════════════════════════════════
   NAV HIGHLIGHT
   ════════════════════════════════════════════════════════════════ */
const sections = document.querySelectorAll('section[id]');
const navLinks = document.querySelectorAll('.nav-links a');
window.addEventListener('scroll', () => {
    let current = '';
    sections.forEach(s => { if (window.scrollY >= s.offsetTop - 120) current = s.id; });
    navLinks.forEach(a => {
        const isActive = a.getAttribute('href') === '#' + current;
        a.style.color = isActive ? '#ffffff' : '';
        a.classList.toggle('active', isActive);
    });
});

/* ════════════════════════════════════════════════════════════════
   CONTACT FORM
   ════════════════════════════════════════════════════════════════ */
function handleFormSubmit(e) {
    e.preventDefault();
    const name  = document.getElementById('form-name').value;
    const email = document.getElementById('form-email').value;
    const msg   = document.getElementById('form-message').value;
    if (!name || !email || !msg) return;
    document.getElementById('form-status').style.display = 'block';
    document.getElementById('form-name').value    = '';
    document.getElementById('form-email').value   = '';
    document.getElementById('form-message').value = '';
}

/* ════════════════════════════════════════════════════════════════
   CAROUSEL
   ════════════════════════════════════════════════════════════════ */
const carousels = {};

function initCarousels() {
    document.querySelectorAll('.carousel-container').forEach(container => {
        const id     = container.id.replace('carousel-', '');
        const slides = container.querySelectorAll('.carousel-slide');

        carousels[id] = { index: 0, interval: null, total: slides.length };

        /* Render PDF thumbnails for slides in this carousel */
        slides.forEach(slide => {
            const thumb = slide.querySelector('.cert-thumb');
            if (thumb && thumb.dataset.pdf) {
                renderThumb(thumb, thumb.dataset.pdf);
            }
        });

        /* Wire click → open modal */
        slides.forEach(slide => {
            const thumb = slide.querySelector('.cert-thumb');
            if (thumb) {
                thumb.style.cursor = 'pointer';
                thumb.addEventListener('click', () => {
                    openCertModal(thumb.dataset.pdf, thumb.dataset.label || '');
                });
            }
        });

        /* Update counter */
        updateCounter(id);

        /* Auto-play only when there's more than one slide */
        if (slides.length > 1) {
            startAutoplay(id);
        } else {
            /* Hide prev/next arrows for single-slide carousels */
            const card = container.closest('.cert-carousel-card');
            if (card) {
                card.querySelectorAll('.carousel-btn').forEach(b => b.style.visibility = 'hidden');
            }
        }
    });
}

function updateCounter(id) {
    const el = document.getElementById(`counter-${id}`);
    if (el && carousels[id]) {
        el.textContent = `${carousels[id].index + 1} / ${carousels[id].total}`;
    }
}

function showSlide(id, index) {
    const container = document.getElementById(`carousel-${id}`);
    if (!container || !carousels[id]) return;
    const slides = container.querySelectorAll('.carousel-slide');
    const total  = slides.length;
    if (!total) return;

    /* Wrap around */
    if (index >= total) index = 0;
    if (index < 0)      index = total - 1;

    slides.forEach(s => s.classList.remove('active'));
    slides[index].classList.add('active');
    carousels[id].index = index;
    updateCounter(id);
}

function moveSlide(id, dir) {
    if (!carousels[id]) return;
    stopAutoplay(id);
    showSlide(id, carousels[id].index + dir);
    startAutoplay(id);
}

function startAutoplay(id) {
    if (!carousels[id] || carousels[id].total <= 1) return;
    stopAutoplay(id);
    carousels[id].interval = setInterval(() => {
        showSlide(id, carousels[id].index + 1);
    }, 5000);
}

function stopAutoplay(id) {
    if (carousels[id] && carousels[id].interval) {
        clearInterval(carousels[id].interval);
        carousels[id].interval = null;
    }
}

/* ════════════════════════════════════════════════════════════════
   PROJECTS — TAP / KEYBOARD EXPAND SUPPORT (COMPLEMENTS CSS HOVER)
   ════════════════════════════════════════════════════════════════ */
function initProjectCards() {
    const cards = document.querySelectorAll('.project-card');
    cards.forEach(card => {
        card.addEventListener('click', e => {
            if (e.target.closest('a, button')) return;
            const willOpen = !card.classList.contains('is-open');
            cards.forEach(c => c.classList.remove('is-open'));
            if (willOpen) card.classList.add('is-open');
        });
        card.addEventListener('keydown', e => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                card.classList.toggle('is-open');
            }
        });
    });
}

/* Boot */
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        initCarousels();
        initProjectCards();
    });
} else {
    initCarousels();
    initProjectCards();
}