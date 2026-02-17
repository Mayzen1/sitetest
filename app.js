/* ============================================
   DataViolet Hub — Script principal
   ============================================
   Gestion complète : navigation, formulaires,
   localStorage, graphiques Chart.js, filtres,
   export/import, feed communautaire.
   ============================================ */

// ============================
// CONSTANTES & CONFIGURATION
// ============================

// Clé de stockage localStorage
const STORAGE_KEY = 'dataviolet_entries';
const COMMUNITY_KEY = 'dataviolet_community';
const THEME_KEY = 'dataviolet_theme';

// Catégories disponibles
const CATEGORIES = ['Personnel', 'Pro', 'Communautaire'];

// Noms anonymes pour le feed communautaire
const ANON_NAMES = [
    'Utilisateur Violet', 'Data Explorer', 'Node Anonyme',
    'Pixel Curieux', 'Agent Données', 'Noeud Connecté',
    'Flux Mystère', 'Hub Voyageur', 'Signal Discret',
    'Violet Wave', 'Data Nomade', 'Echo Numérique'
];

// ============================
// ÉTAT DE L'APPLICATION
// ============================

let state = {
    entries: [],           // Données utilisateur
    community: [],         // Feed communautaire
    currentPage: 'dashboard',
    addStep: 1,            // Étape du formulaire d'ajout
    selectedType: null,    // Type sélectionné (contact/note/file)
    fileData: null,        // Données du fichier uploadé
    deleteTargetId: null,  // ID de l'entrée à supprimer
    chart: null            // Instance Chart.js
};

// ============================
// INITIALISATION
// ============================

document.addEventListener('DOMContentLoaded', () => {
    // Charger les données depuis localStorage
    loadData();

    // Charger le thème sauvegardé
    loadTheme();

    // Initialiser la navigation
    initNavigation();

    // Initialiser le formulaire d'ajout
    initAddForm();

    // Initialiser les filtres de visualisation
    initFilters();

    // Initialiser les paramètres
    initSettings();

    // Initialiser les modales
    initModals();

    // Initialiser le graphique
    initChart();

    // Mettre à jour le dashboard
    updateDashboard();

    // Mettre à jour le stockage utilisé
    updateStorageUsed();
});

// ============================
// GESTION DES DONNÉES (localStorage)
// ============================

// Charger les données depuis localStorage
// API FUTURE : Remplacer par fetch('GET /api/entries')
function loadData() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        state.entries = saved ? JSON.parse(saved) : [];
    } catch (e) {
        console.error('Erreur chargement données:', e);
        state.entries = [];
    }

    try {
        const savedCommunity = localStorage.getItem(COMMUNITY_KEY);
        state.community = savedCommunity ? JSON.parse(savedCommunity) : [];
    } catch (e) {
        state.community = [];
    }
}

// Sauvegarder les données dans localStorage
// API FUTURE : Remplacer par fetch('POST /api/entries', { body: JSON.stringify(entries) })
function saveData() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state.entries));
    } catch (e) {
        console.error('Erreur sauvegarde données:', e);
        showToast('Erreur de sauvegarde. Espace de stockage peut-être plein.', 'error');
    }
}

// Sauvegarder le feed communautaire
// API FUTURE : Remplacer par fetch('POST /api/community', ...)
function saveCommunity() {
    try {
        localStorage.setItem(COMMUNITY_KEY, JSON.stringify(state.community));
    } catch (e) {
        console.error('Erreur sauvegarde communauté:', e);
    }
}

// Ajouter une entrée
function addEntry(entry) {
    entry.id = generateId();
    entry.createdAt = new Date().toISOString();
    state.entries.unshift(entry);
    saveData();
    updateDashboard();
}

// Supprimer une entrée par ID
function deleteEntry(id) {
    state.entries = state.entries.filter(e => e.id !== id);
    saveData();
    updateDashboard();
    renderDataGrid();
}

// Générer un ID unique
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

// ============================
// NAVIGATION
// ============================

function initNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    const hamburger = document.getElementById('hamburger');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');

    // Clic sur les liens de navigation
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const page = link.dataset.page;
            navigateTo(page);
            // Fermer sidebar mobile
            closeSidebar();
        });
    });

    // Lien "Voir tout" dans le dashboard
    document.querySelectorAll('[data-page]').forEach(el => {
        if (!el.classList.contains('nav-link')) {
            el.addEventListener('click', (e) => {
                e.preventDefault();
                navigateTo(el.dataset.page);
            });
        }
    });

    // Bouton "Ajouter" rapide du dashboard
    document.getElementById('btnQuickAdd').addEventListener('click', () => {
        navigateTo('add');
    });

    // Hamburger menu mobile
    hamburger.addEventListener('click', () => {
        sidebar.classList.toggle('open');
        overlay.classList.toggle('active');
        hamburger.setAttribute('aria-expanded',
            sidebar.classList.contains('open'));
    });

    // Fermer sidebar au clic sur l'overlay
    overlay.addEventListener('click', closeSidebar);

    // Navigation par hash URL
    window.addEventListener('hashchange', () => {
        const hash = window.location.hash.replace('#', '');
        if (['dashboard', 'add', 'visualize', 'settings'].includes(hash)) {
            navigateTo(hash);
        }
    });

    // Vérifier le hash initial
    const initialHash = window.location.hash.replace('#', '');
    if (['dashboard', 'add', 'visualize', 'settings'].includes(initialHash)) {
        navigateTo(initialHash);
    }
}

// Naviguer vers une page
function navigateTo(page) {
    state.currentPage = page;

    // Mettre à jour les liens actifs
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.toggle('active', link.dataset.page === page);
        if (link.dataset.page === page) {
            link.setAttribute('aria-current', 'page');
        } else {
            link.removeAttribute('aria-current');
        }
    });

    // Afficher la page correspondante
    document.querySelectorAll('.page').forEach(p => {
        p.classList.remove('active');
    });
    document.getElementById(`page-${page}`).classList.add('active');

    // Actions spécifiques par page
    if (page === 'dashboard') {
        updateDashboard();
    } else if (page === 'visualize') {
        renderDataGrid();
    }

    // Mettre à jour l'URL
    window.location.hash = page;
}

// Fermer la sidebar mobile
function closeSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebarOverlay').classList.remove('active');
    document.getElementById('hamburger').setAttribute('aria-expanded', 'false');
}

// ============================
// DASHBOARD
// ============================

function updateDashboard() {
    // Mettre à jour les statistiques
    const total = state.entries.length;
    const contacts = state.entries.filter(e => e.type === 'contact').length;
    const notes = state.entries.filter(e => e.type === 'note').length;
    const files = state.entries.filter(e => e.type === 'file').length;

    // Animation des compteurs
    animateCounter('statTotal', total);
    animateCounter('statContacts', contacts);
    animateCounter('statNotes', notes);
    animateCounter('statFiles', files);

    // Mettre à jour le graphique
    updateChart();

    // Mettre à jour les entrées récentes (5 dernières)
    renderRecentEntries();

    // Mettre à jour le feed communautaire
    renderCommunityFeed();
}

// Animer un compteur de 0 à la valeur cible
function animateCounter(elementId, target) {
    const el = document.getElementById(elementId);
    const current = parseInt(el.textContent) || 0;

    if (current === target) return;

    const duration = 500;
    const start = performance.now();

    function step(timestamp) {
        const progress = Math.min((timestamp - start) / duration, 1);
        // Fonction ease-out
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.round(current + (target - current) * eased);

        if (progress < 1) {
            requestAnimationFrame(step);
        }
    }

    requestAnimationFrame(step);
}

// Rendre les entrées récentes
function renderRecentEntries() {
    const container = document.getElementById('recentEntries');
    const recent = state.entries.slice(0, 5);

    if (recent.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#6B46C1" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                    <line x1="12" y1="8" x2="12" y2="16"/>
                    <line x1="8" y1="12" x2="16" y2="12"/>
                </svg>
                <p>Aucune donnée enregistrée</p>
                <span>Commencez par ajouter vos premières données</span>
            </div>`;
        return;
    }

    container.innerHTML = recent.map(entry => {
        const icon = getTypeIcon(entry.type);
        const title = getEntryTitle(entry);
        const meta = `${entry.category} · ${formatDate(entry.createdAt)}`;

        return `
            <div class="recent-item" data-id="${entry.id}">
                <div class="recent-icon type-${entry.type}">
                    ${icon}
                </div>
                <div class="recent-info">
                    <div class="recent-title">${escapeHtml(title)}</div>
                    <div class="recent-meta">${meta}</div>
                </div>
                <button class="btn-icon" onclick="previewEntry('${entry.id}')" aria-label="Prévisualiser">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
                    </svg>
                </button>
            </div>`;
    }).join('');
}

// ============================
// GRAPHIQUE (Chart.js)
// ============================

function initChart() {
    const ctx = document.getElementById('mainChart').getContext('2d');

    // Configurer les boutons de type de graphique
    document.querySelectorAll('.chart-type-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.chart-type-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            updateChart(btn.dataset.chart);
        });
    });

    // Créer le graphique initial
    createChart(ctx, 'bar');
}

function createChart(ctx, type) {
    const contacts = state.entries.filter(e => e.type === 'contact').length;
    const notes = state.entries.filter(e => e.type === 'note').length;
    const files = state.entries.filter(e => e.type === 'file').length;

    // Comptages par catégorie
    const personnel = state.entries.filter(e => e.category === 'Personnel').length;
    const pro = state.entries.filter(e => e.category === 'Pro').length;
    const communautaire = state.entries.filter(e => e.category === 'Communautaire').length;

    const isDark = document.body.dataset.theme === 'dark';

    if (state.chart) {
        state.chart.destroy();
    }

    const chartType = type || 'bar';

    state.chart = new Chart(ctx, {
        type: chartType,
        data: {
            labels: ['Contacts', 'Notes', 'Fichiers', 'Personnel', 'Pro', 'Communautaire'],
            datasets: [{
                label: 'Entrées',
                data: [contacts, notes, files, personnel, pro, communautaire],
                backgroundColor: [
                    'rgba(59, 130, 246, 0.7)',
                    'rgba(16, 185, 129, 0.7)',
                    'rgba(245, 158, 11, 0.7)',
                    'rgba(139, 92, 246, 0.7)',
                    'rgba(236, 72, 153, 0.7)',
                    'rgba(34, 211, 238, 0.7)'
                ],
                borderColor: [
                    '#3B82F6',
                    '#10B981',
                    '#F59E0B',
                    '#8B5CF6',
                    '#EC4899',
                    '#22D3EE'
                ],
                borderWidth: 2,
                borderRadius: chartType === 'bar' ? 6 : 0,
                hoverOffset: chartType === 'doughnut' ? 8 : 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: chartType === 'doughnut',
                    position: 'bottom',
                    labels: {
                        color: isDark ? '#B4A5D0' : '#4C3A7A',
                        font: { family: 'Inter', size: 12 },
                        padding: 16,
                        usePointStyle: true,
                        pointStyleWidth: 10
                    }
                },
                tooltip: {
                    backgroundColor: isDark ? '#251740' : '#FFFFFF',
                    titleColor: isDark ? '#EDE9FE' : '#1E1040',
                    bodyColor: isDark ? '#B4A5D0' : '#4C3A7A',
                    borderColor: isDark ? '#6B46C1' : '#C4B5FD',
                    borderWidth: 1,
                    cornerRadius: 8,
                    padding: 12,
                    titleFont: { family: 'Inter', weight: '600' },
                    bodyFont: { family: 'Inter' }
                }
            },
            scales: chartType === 'bar' ? {
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: isDark ? '#8B7AAD' : '#7C6BA0',
                        font: { family: 'Inter', size: 11 },
                        stepSize: 1
                    },
                    grid: {
                        color: isDark ? 'rgba(107, 70, 193, 0.15)' : 'rgba(107, 70, 193, 0.1)'
                    }
                },
                x: {
                    ticks: {
                        color: isDark ? '#8B7AAD' : '#7C6BA0',
                        font: { family: 'Inter', size: 11 }
                    },
                    grid: { display: false }
                }
            } : {},
            animation: {
                duration: 600,
                easing: 'easeOutQuart'
            }
        }
    });
}

function updateChart(type) {
    const ctx = document.getElementById('mainChart').getContext('2d');
    const chartType = type || (document.querySelector('.chart-type-btn.active')?.dataset.chart || 'bar');
    createChart(ctx, chartType);
}

// ============================
// FEED COMMUNAUTAIRE
// ============================

function renderCommunityFeed() {
    const container = document.getElementById('communityFeed');
    const countBadge = document.getElementById('communityCount');

    countBadge.textContent = `${state.community.length} partage${state.community.length > 1 ? 's' : ''}`;

    if (state.community.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#6B46C1" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                    <circle cx="9" cy="7" r="4"/>
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                    <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                </svg>
                <p>Aucun partage pour le moment</p>
                <span>Partagez vos données pour alimenter le feed</span>
            </div>`;
        return;
    }

    container.innerHTML = state.community.slice(0, 20).map(item => {
        const initials = item.name.split(' ').map(w => w[0]).join('').substring(0, 2);
        return `
            <div class="community-item">
                <div class="community-avatar">${initials}</div>
                <div class="community-text">
                    <strong>${escapeHtml(item.name)}</strong>
                    <p>${escapeHtml(item.message)}</p>
                </div>
                <span class="community-time">${formatTimeAgo(item.timestamp)}</span>
            </div>`;
    }).join('');
}

// Partager des données dans le feed communautaire
function shareToFeed() {
    if (state.entries.length === 0) {
        showToast('Ajoutez des données avant de partager', 'error');
        return;
    }

    const name = ANON_NAMES[Math.floor(Math.random() * ANON_NAMES.length)];
    const entryCount = state.entries.length;
    const types = [...new Set(state.entries.map(e => e.type))];
    const typeNames = types.map(t => {
        if (t === 'contact') return 'contacts';
        if (t === 'note') return 'notes';
        return 'fichiers';
    });

    const messages = [
        `A partagé ${entryCount} entrée${entryCount > 1 ? 's' : ''} (${typeNames.join(', ')})`,
        `Contribution de ${entryCount} donnée${entryCount > 1 ? 's' : ''} au hub`,
        `Nouveau partage : ${typeNames.join(' et ')} ajoutés`,
        `+${entryCount} entrée${entryCount > 1 ? 's' : ''} pour la communauté`
    ];

    const newShare = {
        id: generateId(),
        name: name,
        message: messages[Math.floor(Math.random() * messages.length)],
        timestamp: new Date().toISOString()
    };

    state.community.unshift(newShare);
    // Limiter à 50 entrées dans le feed
    if (state.community.length > 50) {
        state.community = state.community.slice(0, 50);
    }
    saveCommunity();
    renderCommunityFeed();
    showToast('Données partagées avec la communauté !', 'success');
}

// ============================
// FORMULAIRE D'AJOUT
// ============================

function initAddForm() {
    // Sélection du type
    document.querySelectorAll('.type-card').forEach(card => {
        card.addEventListener('click', () => {
            document.querySelectorAll('.type-card').forEach(c => c.classList.remove('selected'));
            card.classList.add('selected');
            state.selectedType = card.dataset.type;
        });

        // Double clic pour passer directement à l'étape 2
        card.addEventListener('dblclick', () => {
            state.selectedType = card.dataset.type;
            goToStep(2);
        });
    });

    // Navigation entre étapes
    document.getElementById('btnBackStep1').addEventListener('click', () => goToStep(1));
    document.getElementById('btnToStep3').addEventListener('click', () => validateAndGoToStep3());
    document.getElementById('btnBackStep2').addEventListener('click', () => goToStep(2));
    document.getElementById('btnConfirmAdd').addEventListener('click', () => confirmAdd());

    // Upload de fichier
    initFileUpload();

    // Bouton partager
    document.getElementById('btnShareData').addEventListener('click', shareToFeed);
}

// Naviguer entre les étapes du formulaire
function goToStep(step) {
    // Validation avant passage étape 1 → 2
    if (step === 2 && !state.selectedType) {
        showToast('Veuillez sélectionner un type de données', 'error');
        return;
    }

    state.addStep = step;

    // Mettre à jour la barre de progression
    document.querySelectorAll('.progress-step').forEach((el, i) => {
        el.classList.remove('active', 'completed');
        if (i + 1 < step) el.classList.add('completed');
        if (i + 1 === step) el.classList.add('active');
    });

    // Animer les lignes de progression
    const line1 = document.getElementById('progressLine1');
    const line2 = document.getElementById('progressLine2');
    line1.style.width = step >= 2 ? '100%' : '0';
    line2.style.width = step >= 3 ? '100%' : '0';

    // Afficher l'étape correspondante
    document.querySelectorAll('.form-step').forEach(s => s.classList.remove('active'));
    document.getElementById(`formStep${step}`).classList.add('active');

    // Afficher le bon formulaire à l'étape 2
    if (step === 2) {
        document.querySelectorAll('.data-form').forEach(f => f.style.display = 'none');
        const formMap = { contact: 'formContact', note: 'formNote', file: 'formFile' };
        document.getElementById(formMap[state.selectedType]).style.display = 'flex';
    }
}

// Valider le formulaire et passer à l'étape 3
function validateAndGoToStep3() {
    let valid = true;

    // Nettoyer les erreurs précédentes
    document.querySelectorAll('.field-error').forEach(el => el.textContent = '');

    if (state.selectedType === 'contact') {
        valid = validateContactForm();
    } else if (state.selectedType === 'note') {
        valid = validateNoteForm();
    } else if (state.selectedType === 'file') {
        valid = validateFileForm();
    }

    if (valid) {
        buildConfirmSummary();
        goToStep(3);
    }
}

// Validation du formulaire contact
function validateContactForm() {
    let valid = true;
    const name = document.getElementById('contactName').value.trim();
    const email = document.getElementById('contactEmail').value.trim();

    if (!name) {
        document.getElementById('errorContactName').textContent = 'Le nom est obligatoire';
        valid = false;
    }

    if (!email) {
        document.getElementById('errorContactEmail').textContent = "L'email est obligatoire";
        valid = false;
    } else if (!isValidEmail(email)) {
        document.getElementById('errorContactEmail').textContent = "Format d'email invalide";
        valid = false;
    }

    return valid;
}

// Validation du formulaire note
function validateNoteForm() {
    let valid = true;
    const title = document.getElementById('noteTitle').value.trim();
    const content = document.getElementById('noteContent').value.trim();

    if (!title) {
        document.getElementById('errorNoteTitle').textContent = 'Le titre est obligatoire';
        valid = false;
    }

    if (!content) {
        document.getElementById('errorNoteContent').textContent = 'Le contenu est obligatoire';
        valid = false;
    }

    return valid;
}

// Validation du formulaire fichier
function validateFileForm() {
    if (!state.fileData) {
        document.getElementById('errorFile').textContent = 'Veuillez sélectionner un fichier';
        return false;
    }
    return true;
}

// Vérifier le format email
function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Construire le résumé de confirmation
function buildConfirmSummary() {
    const summary = document.getElementById('confirmSummary');
    let rows = '';

    const typeNames = { contact: 'Contact', note: 'Note', file: 'Fichier' };
    rows += confirmRow('Type', typeNames[state.selectedType]);

    if (state.selectedType === 'contact') {
        rows += confirmRow('Nom', document.getElementById('contactName').value);
        rows += confirmRow('Email', document.getElementById('contactEmail').value);
        const phone = document.getElementById('contactPhone').value;
        if (phone) rows += confirmRow('Téléphone', phone);
        rows += confirmRow('Catégorie', document.getElementById('contactCategory').value);
        const tags = document.getElementById('contactTags').value;
        if (tags) rows += confirmRow('Tags', tags);
    } else if (state.selectedType === 'note') {
        rows += confirmRow('Titre', document.getElementById('noteTitle').value);
        const content = document.getElementById('noteContent').value;
        rows += confirmRow('Contenu', content.length > 80 ? content.substring(0, 80) + '...' : content);
        rows += confirmRow('Catégorie', document.getElementById('noteCategory').value);
        const tags = document.getElementById('noteTags').value;
        if (tags) rows += confirmRow('Tags', tags);
    } else if (state.selectedType === 'file') {
        rows += confirmRow('Fichier', state.fileData?.name || 'Non défini');
        rows += confirmRow('Taille', formatFileSize(state.fileData?.size || 0));
        rows += confirmRow('Catégorie', document.getElementById('fileCategory').value);
        const tags = document.getElementById('fileTags').value;
        if (tags) rows += confirmRow('Tags', tags);
    }

    summary.innerHTML = rows;
}

// Créer une ligne de confirmation
function confirmRow(label, value) {
    return `<div class="confirm-row">
        <span class="label">${label}</span>
        <span class="value">${escapeHtml(value)}</span>
    </div>`;
}

// Confirmer l'ajout de données
function confirmAdd() {
    let entry = {};

    if (state.selectedType === 'contact') {
        entry = {
            type: 'contact',
            name: document.getElementById('contactName').value.trim(),
            email: document.getElementById('contactEmail').value.trim(),
            phone: document.getElementById('contactPhone').value.trim(),
            category: document.getElementById('contactCategory').value,
            tags: parseTags(document.getElementById('contactTags').value)
        };
    } else if (state.selectedType === 'note') {
        entry = {
            type: 'note',
            title: document.getElementById('noteTitle').value.trim(),
            content: document.getElementById('noteContent').value.trim(),
            category: document.getElementById('noteCategory').value,
            tags: parseTags(document.getElementById('noteTags').value)
        };
    } else if (state.selectedType === 'file') {
        entry = {
            type: 'file',
            fileName: state.fileData.name,
            fileSize: state.fileData.size,
            fileType: state.fileData.type,
            fileContent: state.fileData.content,
            category: document.getElementById('fileCategory').value,
            tags: parseTags(document.getElementById('fileTags').value)
        };
    }

    // Ajouter l'entrée
    addEntry(entry);

    // Toast de succès
    showToast('Données ajoutées avec succès !', 'success');

    // Réinitialiser le formulaire
    resetAddForm();

    // Retourner au dashboard
    navigateTo('dashboard');
}

// Réinitialiser le formulaire d'ajout
function resetAddForm() {
    state.selectedType = null;
    state.fileData = null;
    state.addStep = 1;

    // Réinitialiser les formulaires
    document.querySelectorAll('.data-form').forEach(f => f.reset());
    document.querySelectorAll('.type-card').forEach(c => c.classList.remove('selected'));
    document.querySelectorAll('.field-error').forEach(el => el.textContent = '');

    // Cacher la preview fichier
    document.getElementById('filePreview').style.display = 'none';

    // Retour à l'étape 1
    goToStep(1);
}

// Parser les tags depuis une chaîne
function parseTags(str) {
    if (!str) return [];
    return str.split(',').map(t => t.trim()).filter(t => t.length > 0);
}

// ============================
// UPLOAD DE FICHIER
// ============================

function initFileUpload() {
    const dropZone = document.getElementById('fileDropZone');
    const fileInput = document.getElementById('fileInput');
    const removeBtn = document.getElementById('removeFile');

    // Clic sur la zone pour ouvrir le sélecteur de fichier
    dropZone.addEventListener('click', () => fileInput.click());

    // Changement de fichier
    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            handleFile(e.target.files[0]);
        }
    });

    // Drag and drop
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('dragover');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        if (e.dataTransfer.files.length > 0) {
            handleFile(e.dataTransfer.files[0]);
        }
    });

    // Retirer le fichier
    removeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        state.fileData = null;
        fileInput.value = '';
        document.getElementById('filePreview').style.display = 'none';
    });
}

// Traiter un fichier uploadé
function handleFile(file) {
    // Vérification du type
    const validTypes = ['text/csv', 'application/json', 'text/plain'];
    const validExtensions = ['.csv', '.json'];
    const ext = '.' + file.name.split('.').pop().toLowerCase();

    if (!validTypes.includes(file.type) && !validExtensions.includes(ext)) {
        showToast('Format non supporté. Utilisez CSV ou JSON.', 'error');
        return;
    }

    // Vérification de la taille (5 Mo max)
    if (file.size > 5 * 1024 * 1024) {
        showToast('Le fichier est trop volumineux (max 5 Mo)', 'error');
        return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
        const content = e.target.result;
        state.fileData = {
            name: file.name,
            size: file.size,
            type: file.type || ext,
            content: content
        };

        // Afficher la preview
        document.getElementById('filePreview').style.display = 'block';
        document.getElementById('fileName').textContent = file.name;
        document.getElementById('fileContentPreview').textContent =
            content.length > 500 ? content.substring(0, 500) + '\n...' : content;
    };
    reader.readAsText(file);
}

// ============================
// VISUALISATION DES DONNÉES
// ============================

function initFilters() {
    const searchInput = document.getElementById('searchInput');
    const filterCategory = document.getElementById('filterCategory');
    const filterType = document.getElementById('filterType');
    const sortBy = document.getElementById('sortBy');

    // Recherche en temps réel (avec debounce)
    let searchTimeout;
    searchInput.addEventListener('input', () => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(renderDataGrid, 300);
    });

    // Filtres instantanés
    filterCategory.addEventListener('change', renderDataGrid);
    filterType.addEventListener('change', renderDataGrid);
    sortBy.addEventListener('change', renderDataGrid);

    // Export
    document.getElementById('btnExportCSV').addEventListener('click', () => exportData('csv'));
    document.getElementById('btnExportJSON').addEventListener('click', () => exportData('json'));
}

// Rendre la grille de données avec filtres et tri
function renderDataGrid() {
    const grid = document.getElementById('dataGrid');
    let entries = [...state.entries];

    // Filtrer par recherche
    const search = document.getElementById('searchInput').value.toLowerCase().trim();
    if (search) {
        entries = entries.filter(e => {
            const searchable = [
                getEntryTitle(e),
                e.category,
                e.type,
                e.email || '',
                e.content || '',
                ...(e.tags || [])
            ].join(' ').toLowerCase();
            return searchable.includes(search);
        });
    }

    // Filtrer par catégorie
    const category = document.getElementById('filterCategory').value;
    if (category) {
        entries = entries.filter(e => e.category === category);
    }

    // Filtrer par type
    const type = document.getElementById('filterType').value;
    if (type) {
        entries = entries.filter(e => e.type === type);
    }

    // Trier
    const sortBy = document.getElementById('sortBy').value;
    entries = sortEntries(entries, sortBy);

    // Mettre à jour le compteur
    document.getElementById('vizCount').textContent =
        `${entries.length} entrée${entries.length > 1 ? 's' : ''} trouvée${entries.length > 1 ? 's' : ''}`;

    // Rendu
    if (entries.length === 0) {
        grid.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1;">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#6B46C1" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
                <p>${search ? 'Aucun résultat pour cette recherche' : 'Aucune donnée à afficher'}</p>
                <span>${search ? 'Essayez avec d\'autres mots-clés' : 'Ajoutez des données pour les voir ici'}</span>
            </div>`;
        return;
    }

    grid.innerHTML = entries.map(entry => renderDataCard(entry)).join('');
}

// Rendre une carte de données
function renderDataCard(entry) {
    const title = getEntryTitle(entry);
    const excerpt = getEntryExcerpt(entry);
    const typeLabel = { contact: 'Contact', note: 'Note', file: 'Fichier' }[entry.type];
    const tags = (entry.tags || []).slice(0, 3);

    return `
        <div class="data-card" data-id="${entry.id}">
            <div class="data-card-header">
                <span class="data-card-type type-${entry.type}">${typeLabel}</span>
                <div class="data-card-actions">
                    <button class="btn-icon" onclick="previewEntry('${entry.id}')" aria-label="Prévisualiser" title="Prévisualiser">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
                        </svg>
                    </button>
                    <button class="btn-icon" onclick="promptDelete('${entry.id}')" aria-label="Supprimer" title="Supprimer">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                        </svg>
                    </button>
                </div>
            </div>
            <div class="data-card-title">${escapeHtml(title)}</div>
            <div class="data-card-excerpt">${escapeHtml(excerpt)}</div>
            ${tags.length > 0 ? `
                <div class="data-card-tags">
                    ${tags.map(t => `<span class="tag">${escapeHtml(t)}</span>`).join('')}
                </div>` : ''}
            <div class="data-card-footer">
                <span class="data-card-category">${entry.category}</span>
                <span class="data-card-date">${formatDate(entry.createdAt)}</span>
            </div>
        </div>`;
}

// Trier les entrées
function sortEntries(entries, sortBy) {
    switch (sortBy) {
        case 'date-desc':
            return entries.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        case 'date-asc':
            return entries.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        case 'name-asc':
            return entries.sort((a, b) => getEntryTitle(a).localeCompare(getEntryTitle(b)));
        case 'name-desc':
            return entries.sort((a, b) => getEntryTitle(b).localeCompare(getEntryTitle(a)));
        case 'category':
            return entries.sort((a, b) => a.category.localeCompare(b.category));
        default:
            return entries;
    }
}

// ============================
// PREVIEW & SUPPRESSION (Modales)
// ============================

function initModals() {
    // Modal de preview
    document.getElementById('closePreview').addEventListener('click', closePreviewModal);
    document.getElementById('previewModal').addEventListener('click', (e) => {
        if (e.target === e.currentTarget) closePreviewModal();
    });

    // Modal de suppression
    document.getElementById('closeDelete').addEventListener('click', closeDeleteModal);
    document.getElementById('cancelDelete').addEventListener('click', closeDeleteModal);
    document.getElementById('confirmDelete').addEventListener('click', () => {
        if (state.deleteTargetId) {
            deleteEntry(state.deleteTargetId);
            closeDeleteModal();
            showToast('Entrée supprimée', 'info');
        }
    });
    document.getElementById('deleteModal').addEventListener('click', (e) => {
        if (e.target === e.currentTarget) closeDeleteModal();
    });

    // Fermer les modales avec Escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closePreviewModal();
            closeDeleteModal();
        }
    });
}

// Prévisualiser une entrée
function previewEntry(id) {
    const entry = state.entries.find(e => e.id === id);
    if (!entry) return;

    const modal = document.getElementById('previewModal');
    const title = document.getElementById('previewTitle');
    const body = document.getElementById('previewBody');

    title.textContent = getEntryTitle(entry);

    let html = '';

    if (entry.type === 'contact') {
        html += previewField('Nom', entry.name);
        html += previewField('Email', entry.email);
        if (entry.phone) html += previewField('Téléphone', entry.phone);
        html += previewField('Catégorie', entry.category);
        if (entry.tags?.length) html += previewField('Tags', entry.tags.join(', '));
    } else if (entry.type === 'note') {
        html += previewField('Titre', entry.title);
        html += previewField('Contenu', entry.content);
        html += previewField('Catégorie', entry.category);
        if (entry.tags?.length) html += previewField('Tags', entry.tags.join(', '));
    } else if (entry.type === 'file') {
        html += previewField('Fichier', entry.fileName);
        html += previewField('Taille', formatFileSize(entry.fileSize));
        html += previewField('Catégorie', entry.category);
        if (entry.tags?.length) html += previewField('Tags', entry.tags.join(', '));
        if (entry.fileContent) {
            const preview = entry.fileContent.length > 1000
                ? entry.fileContent.substring(0, 1000) + '\n...'
                : entry.fileContent;
            html += `<div class="preview-field">
                <div class="label">Contenu</div>
                <pre class="file-content-preview">${escapeHtml(preview)}</pre>
            </div>`;
        }
    }

    html += previewField('Date d\'ajout', formatDate(entry.createdAt));

    body.innerHTML = html;
    modal.classList.add('active');
}

function previewField(label, value) {
    return `<div class="preview-field">
        <div class="label">${label}</div>
        <div class="value">${escapeHtml(value)}</div>
    </div>`;
}

function closePreviewModal() {
    document.getElementById('previewModal').classList.remove('active');
}

// Demander la suppression
function promptDelete(id) {
    state.deleteTargetId = id;
    document.getElementById('deleteModal').classList.add('active');
}

function closeDeleteModal() {
    state.deleteTargetId = null;
    document.getElementById('deleteModal').classList.remove('active');
}

// ============================
// PARAMÈTRES
// ============================

function initSettings() {
    // Toggle thème
    const themeToggle = document.getElementById('themeToggle');
    themeToggle.addEventListener('change', () => {
        const theme = themeToggle.checked ? 'dark' : 'light';
        document.body.dataset.theme = theme;
        localStorage.setItem(THEME_KEY, theme);
        // Mettre à jour le graphique pour le nouveau thème
        updateChart();
    });

    // Export complet
    document.getElementById('btnExportAll').addEventListener('click', () => {
        const data = {
            entries: state.entries,
            community: state.community,
            exportDate: new Date().toISOString(),
            version: '1.0.0'
        };
        downloadFile(JSON.stringify(data, null, 2), 'dataviolet-backup.json', 'application/json');
        showToast('Backup exporté avec succès', 'success');
    });

    // Import complet
    document.getElementById('btnImportAll').addEventListener('click', () => {
        document.getElementById('importFileInput').click();
    });

    document.getElementById('importFileInput').addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            const reader = new FileReader();
            reader.onload = (ev) => {
                try {
                    const data = JSON.parse(ev.target.result);
                    if (data.entries && Array.isArray(data.entries)) {
                        state.entries = data.entries;
                        saveData();
                        if (data.community && Array.isArray(data.community)) {
                            state.community = data.community;
                            saveCommunity();
                        }
                        updateDashboard();
                        showToast(`${data.entries.length} entrées importées`, 'success');
                        updateStorageUsed();
                    } else {
                        showToast('Format de backup invalide', 'error');
                    }
                } catch {
                    showToast('Erreur lors de la lecture du fichier', 'error');
                }
            };
            reader.readAsText(e.target.files[0]);
            e.target.value = '';
        }
    });

    // Supprimer toutes les données
    document.getElementById('btnClearAll').addEventListener('click', () => {
        if (confirm('Voulez-vous vraiment supprimer TOUTES les données ? Cette action est irréversible.')) {
            state.entries = [];
            state.community = [];
            localStorage.removeItem(STORAGE_KEY);
            localStorage.removeItem(COMMUNITY_KEY);
            updateDashboard();
            renderDataGrid();
            showToast('Toutes les données ont été supprimées', 'info');
            updateStorageUsed();
        }
    });
}

// Charger le thème sauvegardé
function loadTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    // Par défaut : sombre
    const theme = saved || 'dark';
    document.body.dataset.theme = theme;
    document.getElementById('themeToggle').checked = theme === 'dark';
}

// Mettre à jour l'espace de stockage utilisé
function updateStorageUsed() {
    let total = 0;
    for (let key in localStorage) {
        if (localStorage.hasOwnProperty(key)) {
            total += localStorage[key].length * 2; // UTF-16
        }
    }
    const used = formatFileSize(total);
    document.getElementById('storageUsed').textContent = `${used} utilisés sur ~5 Mo`;
}

// ============================
// EXPORT DE DONNÉES
// ============================

function exportData(format) {
    if (state.entries.length === 0) {
        showToast('Aucune donnée à exporter', 'error');
        return;
    }

    if (format === 'json') {
        downloadFile(
            JSON.stringify(state.entries, null, 2),
            'dataviolet-export.json',
            'application/json'
        );
    } else if (format === 'csv') {
        const csv = convertToCSV(state.entries);
        downloadFile(csv, 'dataviolet-export.csv', 'text/csv');
    }

    showToast(`Export ${format.toUpperCase()} téléchargé`, 'success');
}

// Convertir les entrées en CSV
function convertToCSV(entries) {
    const headers = ['id', 'type', 'name', 'email', 'phone', 'title', 'content', 'fileName', 'category', 'tags', 'createdAt'];
    const rows = entries.map(e => {
        return headers.map(h => {
            let val = e[h] || '';
            if (Array.isArray(val)) val = val.join('; ');
            // Échapper les guillemets et entourer si contient virgule
            val = String(val).replace(/"/g, '""');
            if (val.includes(',') || val.includes('"') || val.includes('\n')) {
                val = `"${val}"`;
            }
            return val;
        }).join(',');
    });
    return [headers.join(','), ...rows].join('\n');
}

// Télécharger un fichier
function downloadFile(content, filename, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// ============================
// NOTIFICATIONS TOAST
// ============================

function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');

    const icons = {
        success: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#10B981" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
        error: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#EF4444" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
        info: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8B5CF6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>'
    };

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `${icons[type] || icons.info}<span class="toast-message">${escapeHtml(message)}</span>`;

    container.appendChild(toast);

    // Auto-disparition après 3.5s
    setTimeout(() => {
        toast.classList.add('toast-exit');
        setTimeout(() => toast.remove(), 300);
    }, 3500);
}

// ============================
// UTILITAIRES
// ============================

// Obtenir le titre d'une entrée
function getEntryTitle(entry) {
    switch (entry.type) {
        case 'contact': return entry.name || 'Contact sans nom';
        case 'note': return entry.title || 'Note sans titre';
        case 'file': return entry.fileName || 'Fichier inconnu';
        default: return 'Entrée';
    }
}

// Obtenir un extrait d'une entrée
function getEntryExcerpt(entry) {
    switch (entry.type) {
        case 'contact': return entry.email + (entry.phone ? ` · ${entry.phone}` : '');
        case 'note': return entry.content || '';
        case 'file': return `${entry.fileName} (${formatFileSize(entry.fileSize)})`;
        default: return '';
    }
}

// Obtenir l'icône SVG d'un type
function getTypeIcon(type) {
    const icons = {
        contact: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
        note: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
        file: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><polyline points="13 2 13 9 20 9"/></svg>'
    };
    return icons[type] || '';
}

// Formater une date
function formatDate(isoString) {
    const date = new Date(isoString);
    return date.toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    });
}

// Formater en "il y a X..."
function formatTimeAgo(isoString) {
    const now = new Date();
    const date = new Date(isoString);
    const diff = Math.floor((now - date) / 1000);

    if (diff < 60) return 'À l\'instant';
    if (diff < 3600) return `Il y a ${Math.floor(diff / 60)}m`;
    if (diff < 86400) return `Il y a ${Math.floor(diff / 3600)}h`;
    if (diff < 604800) return `Il y a ${Math.floor(diff / 86400)}j`;
    return formatDate(isoString);
}

// Formater la taille d'un fichier
function formatFileSize(bytes) {
    if (bytes === 0) return '0 o';
    const units = ['o', 'Ko', 'Mo', 'Go'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return parseFloat((bytes / Math.pow(1024, i)).toFixed(1)) + ' ' + units[i];
}

// Échapper le HTML pour prévenir les injections XSS
function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}
