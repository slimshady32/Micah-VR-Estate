/**
 * Micah VR Estate — Ayi Mensah Homes
 * Pure HTML/CSS/JS — no server, works from file://
 * Data stored in localStorage under key "mvr_properties"
 */

const App = {

  /* ── STATE ─────────────────────────────────────────────────────── */
  state: {
    properties: [],
    query:      '',
    sort:       'newest',
  },

  _newCover:        null,
  _editCover:       null,
  _rooms:           [],
  _toastTimer:      null,
  _detailProp:      null,
  _pannellumViewer: null,
  _activeRoomId:    null,
  _isTransitioning: false,
  _detailGalleryPhotos: [],

  /* ── INIT ──────────────────────────────────────────────────────── */
  init() {
    this._load();
    this._render();
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') { this._closeAll(); this.closeLightbox(); }
    });
  },

  /* ── PERSISTENCE ───────────────────────────────────────────────── */
  _load() {
    try {
      const raw = localStorage.getItem('mvr_properties');
      this.state.properties = raw ? JSON.parse(raw) : [];
    } catch {
      this.state.properties = [];
    }
  },

  _save() {
    localStorage.setItem('mvr_properties', JSON.stringify(this.state.properties));
  },

  /* ── RENDER ────────────────────────────────────────────────────── */
  _render() {
    this._renderStats();
    this._renderGrid();
  },

  _renderStats() {
    const all   = this.state.properties;
    const tours = all.filter(p =>
      p.rooms && p.rooms.some(r => r.panoramas && r.panoramas.length)
    ).length;
    const rooms = all.reduce((n, p) => n + (p.rooms ? p.rooms.length : 0), 0);

    _el('stat-total').textContent = all.length;
    _el('stat-tours').textContent = tours;
    _el('stat-rooms').textContent = rooms;
    _el('prop-count').textContent = all.length;
  },

  _renderGrid() {
    const grid = _el('property-grid');
    let list = [...this.state.properties];

    const q = this.state.query.toLowerCase().trim();
    if (q) {
      list = list.filter(p =>
        _lc(p.name).includes(q) ||
        _lc(p.location).includes(q) ||
        _lc(p.description).includes(q)
      );
    }

    switch (this.state.sort) {
      case 'oldest':   list.sort((a,b) => a.createdAt - b.createdAt); break;
      case 'name':     list.sort((a,b) => _lc(a.name).localeCompare(_lc(b.name))); break;
      case 'price-hi': list.sort((a,b) => _price(b.price) - _price(a.price)); break;
      case 'price-lo': list.sort((a,b) => _price(a.price) - _price(b.price)); break;
      default:         list.sort((a,b) => b.createdAt - a.createdAt);
    }

    grid.innerHTML = list.length
      ? list.map((p, i) => this._cardHTML(p, i)).join('')
      : this._emptyHTML(!!q);
  },

  /* ── CARD ──────────────────────────────────────────────────────── */
  _cardHTML(p, i) {
    const hasTour = p.rooms && p.rooms.some(r => r.panoramas && r.panoramas.length);

    const thumb = p.coverImage
      ? `<img src="${p.coverImage}" alt="${_esc(p.name)}" loading="lazy" />`
      : `<div class="card-thumb-placeholder">
           <svg width="36" height="36" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1">
             <rect x="3" y="3" width="18" height="18" rx="2.5"/>
             <circle cx="8.5" cy="8.5" r="1.5"/>
             <path stroke-linecap="round" stroke-linejoin="round" d="m21 15-5-5L5 21"/>
           </svg>
           <span>No image</span>
         </div>`;

    const pills = [];
    if (p.bedrooms)  pills.push(_pill(_iconBed(),  `${p.bedrooms} bed${p.bedrooms!==1?'s':''}`));
    if (p.bathrooms) pills.push(_pill(_iconBath(), `${p.bathrooms} bath${p.bathrooms!==1?'s':''}`));
    if (p.sqft)      pills.push(_pill(_iconArea(), `${Number(p.sqft).toLocaleString()} ft²`));

    const roomCount = p.rooms ? p.rooms.length : 0;

    return `
    <div class="property-card" style="animation-delay:${i*0.045}s">
      <div class="card-clickable" onclick="App.openDetail('${p.id}')">
      <div class="card-thumb">
        ${thumb}
        ${hasTour ? '<span class="card-badge badge-tour">360° Tour</span>' : ''}
      </div>
      <div class="card-body">
        <div class="card-name" title="${_esc(p.name)}">${_esc(p.name)}</div>
        ${p.location
          ? `<div class="card-location">
               <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5" style="flex-shrink:0;opacity:.5">
                 <path stroke-linecap="round" stroke-linejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/>
                 <path stroke-linecap="round" stroke-linejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/>
               </svg>
               ${_esc(p.location)}
             </div>`
          : ''}
        ${p.price
          ? `<div class="card-price">${_esc(p.price)}</div>`
          : `<div class="card-price-empty"></div>`}
        ${pills.length ? `<div class="card-specs">${pills.join('')}</div>` : ''}
        ${roomCount
          ? `<div class="card-rooms-info">
               <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" style="opacity:.4;flex-shrink:0">
                 <path stroke-linecap="round" stroke-linejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3"/>
               </svg>
               ${roomCount} room${roomCount!==1?'s':''}
             </div>`
          : ''}
        <div class="card-date">
          <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" style="opacity:.4;flex-shrink:0">
            <rect x="3" y="4" width="18" height="18" rx="2"/>
            <path stroke-linecap="round" d="M16 2v4M8 2v4M3 10h18"/>
          </svg>
          Added ${_fmtDate(p.createdAt)}
        </div>
      </div>
      </div>
      <div class="card-footer">
        <button class="btn-ghost" onclick="App.openEdit('${p.id}')">
          ${_iconEdit()} Edit
        </button>
        <button class="btn-danger" onclick="App.openConfirmDelete('${p.id}')">
          ${_iconTrash()} Delete
        </button>
      </div>
    </div>`;
  },

  /* ── EMPTY STATE ───────────────────────────────────────────────── */
  _emptyHTML(isSearch) {
    if (isSearch) {
      return `
      <div class="empty-state">
        <div class="empty-icon">
          <svg width="30" height="30" fill="none" viewBox="0 0 24 24" stroke="#555" stroke-width="1.5">
            <circle cx="11" cy="11" r="8"/>
            <path stroke-linecap="round" d="m21 21-4.35-4.35"/>
          </svg>
        </div>
        <div class="empty-title">No results found</div>
        <div class="empty-sub">No properties match your search. Try a different name or location.</div>
        <button class="btn-outline" onclick="App.clearSearch()">Clear Search</button>
      </div>`;
    }
    return `
    <div class="empty-state">
      <div class="empty-icon">
        <svg width="32" height="32" fill="none" viewBox="0 0 24 24" stroke="#d4a853" stroke-width="1.4">
          <path stroke-linecap="round" stroke-linejoin="round"
            d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/>
        </svg>
      </div>
      <div class="empty-title">No properties yet</div>
      <div class="empty-sub">No properties yet — click <strong>New Property</strong> to get started</div>
      <button class="btn-gold" onclick="App.showNew()">
        <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.8">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4"/>
        </svg>
        New Property
      </button>
    </div>`;
  },

  /* ── SCREEN NAVIGATION ─────────────────────────────────────────── */
  showNew() {
    // Clear property detail fields
    ['f-name','f-price','f-location','f-beds','f-baths','f-sqft','f-desc']
      .forEach(id => { const e = _el(id); if (e) e.value = ''; });
    const prev = _el('cover-preview');
    if (prev) { prev.style.display = 'none'; prev.src = ''; }
    const fc = _el('f-cover'); if (fc) fc.value = '';
    this._newCover = null;

    // Clear rooms
    this._rooms = [];
    _el('rooms-container').innerHTML = '';
    _el('rooms-empty').style.display = 'flex';

    // Switch screens
    _el('screen-dashboard').classList.remove('active');
    _el('screen-new').classList.add('active');

    // Hide dashboard header controls
    _el('header-search').style.display = 'none';
    _el('header-sort').style.display   = 'none';
    _el('header-new-btn').style.display = 'none';

    window.scrollTo(0, 0);
  },

  goBack() {
    _el('screen-new').classList.remove('active');
    _el('screen-dashboard').classList.add('active');

    // Restore header controls
    _el('header-search').style.display  = '';
    _el('header-sort').style.display    = '';
    _el('header-new-btn').style.display = '';

    window.scrollTo(0, 0);
  },

  /* ── NEW PROPERTY SAVE ─────────────────────────────────────────── */
  saveNew() {
    const name = (_el('f-name').value || '').trim();
    if (!name) {
      this.toast('Property name is required.', 'error');
      _el('f-name').focus();
      return;
    }

    // Collect rooms — read names from live DOM inputs
    const rooms = this._rooms.map((r, idx) => ({
      id:        _uuid(),
      name:      (_el(`room-name-${r.tid}`)?.value || '').trim() || `Room ${idx + 1}`,
      panoramas: r.panorama ? [r.panorama] : [],
      photos:    r.photos,
    }));

    const prop = {
      id:          _uuid(),
      name,
      price:       (_el('f-price').value    || '').trim(),
      location:    (_el('f-location').value || '').trim(),
      bedrooms:    parseInt(_el('f-beds').value)  || 0,
      bathrooms:   parseInt(_el('f-baths').value) || 0,
      sqft:        parseInt(_el('f-sqft').value)  || 0,
      description: (_el('f-desc').value    || '').trim(),
      coverImage:  this._newCover || null,
      rooms,
      createdAt:   Date.now(),
      updatedAt:   Date.now(),
    };

    this.state.properties.unshift(prop);
    this._save();
    this._render();
    this.goBack();
    this.toast(`"${name}" saved!`, 'success');
  },

  /* ── ROOM MANAGEMENT ───────────────────────────────────────────── */
  addRoom() {
    const tid  = _uuid().slice(0, 8);
    const room = { tid, panorama: null, photos: [] };
    this._rooms.push(room);

    const container = _el('rooms-container');
    const div = document.createElement('div');
    div.id        = `room-${tid}`;
    div.className = 'room-card';
    div.innerHTML = this._roomCardHTML(tid, this._rooms.length);
    container.appendChild(div);

    _el('rooms-empty').style.display = 'none';

    // Focus the new room name input
    const input = _el(`room-name-${tid}`);
    if (input) setTimeout(() => input.focus(), 50);
  },

  _roomCardHTML(tid, index) {
    return `
      <div class="room-card-header">
        <span class="room-index-badge">${index}</span>
        <input
          id="room-name-${tid}"
          class="room-name-input"
          type="text"
          placeholder="e.g. Living Room, Master Bedroom, Kitchen…"
        />
        <button class="room-remove-btn" onclick="App.removeRoom('${tid}')">
          <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/>
          </svg>
          Remove
        </button>
      </div>

      <div class="room-uploads-grid">

        <!-- 360° Panorama column -->
        <div class="room-upload-col">
          <div class="room-upload-col-label">
            <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/>
              <ellipse cx="12" cy="12" rx="10" ry="4"/>
              <path stroke-linecap="round" d="M12 2v20"/>
            </svg>
            360° Panorama
          </div>
          <label class="form-file-zone room-upload-zone" for="pano-${tid}">
            <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="#444" stroke-width="1.4">
              <circle cx="12" cy="12" r="10"/>
              <ellipse cx="12" cy="12" rx="10" ry="4"/>
              <path stroke-linecap="round" d="M12 2v20"/>
            </svg>
            <span>Upload 360° image</span>
            <small>Equirectangular JPG / PNG</small>
          </label>
          <input id="pano-${tid}" type="file" accept="image/*" class="hidden"
                 onchange="App.onPanoPick(this,'${tid}')" />
          <div id="pano-prev-${tid}"></div>
        </div>

        <!-- Gallery photos column -->
        <div class="room-upload-col">
          <div class="room-upload-col-label">
            <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <rect x="3" y="3" width="18" height="18" rx="2"/>
              <circle cx="8.5" cy="8.5" r="1.5"/>
              <path stroke-linecap="round" stroke-linejoin="round" d="m21 15-5-5L5 21"/>
            </svg>
            Gallery Photos
          </div>
          <label class="form-file-zone room-upload-zone" for="gallery-${tid}">
            <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="#444" stroke-width="1.4">
              <rect x="3" y="3" width="18" height="18" rx="2"/>
              <circle cx="8.5" cy="8.5" r="1.5"/>
              <path stroke-linecap="round" stroke-linejoin="round" d="m21 15-5-5L5 21"/>
            </svg>
            <span>Upload photos</span>
            <small>Select multiple files</small>
          </label>
          <input id="gallery-${tid}" type="file" accept="image/*" multiple class="hidden"
                 onchange="App.onGalleryPick(this,'${tid}')" />
          <div id="gallery-prev-${tid}" class="gallery-thumbs"></div>
        </div>

      </div>`;
  },

  removeRoom(tid) {
    this._rooms = this._rooms.filter(r => r.tid !== tid);
    const el = _el(`room-${tid}`);
    if (el) el.remove();

    // Renumber remaining badge indices
    this._rooms.forEach((r, i) => {
      const badge = document.querySelector(`#room-${r.tid} .room-index-badge`);
      if (badge) badge.textContent = i + 1;
    });

    if (!this._rooms.length) _el('rooms-empty').style.display = 'flex';
  },

  /* ── IMAGE UPLOADS ─────────────────────────────────────────────── */
  onCoverPick(input, previewId) {
    const file = input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
      const b64 = e.target.result;
      if (previewId === 'cover-preview') this._newCover  = b64;
      else                               this._editCover = b64;
      const prev = _el(previewId);
      prev.src = b64;
      prev.style.display = 'block';
    };
    reader.readAsDataURL(file);
  },

  onPanoPick(input, tid) {
    const file = input.files[0];
    if (!file) return;
    const room = this._rooms.find(r => r.tid === tid);
    if (!room) return;
    const reader = new FileReader();
    reader.onload = e => {
      room.panorama = { dataUrl: e.target.result, fileName: file.name };
      this._renderPanoPreview(tid);
    };
    reader.readAsDataURL(file);
  },

  _renderPanoPreview(tid) {
    const room = this._rooms.find(r => r.tid === tid);
    const container = _el(`pano-prev-${tid}`);
    if (!container || !room || !room.panorama) return;
    container.innerHTML = `
      <div class="pano-preview-wrap">
        <img src="${room.panorama.dataUrl}" class="pano-preview-img" alt="360° preview" />
        <div class="pano-preview-badge">
          <svg width="9" height="9" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
            <circle cx="12" cy="12" r="10"/>
            <ellipse cx="12" cy="12" rx="10" ry="4"/>
          </svg>
          360° Ready · ${_esc(room.panorama.fileName)}
        </div>
      </div>`;
  },

  onGalleryPick(input, tid) {
    const files = Array.from(input.files);
    if (!files.length) return;
    const room = this._rooms.find(r => r.tid === tid);
    if (!room) return;

    // Reset input so the same files can be re-added if needed
    const inputEl = input;

    let remaining = files.length;
    const batch = new Array(files.length);

    files.forEach((file, idx) => {
      const reader = new FileReader();
      reader.onload = e => {
        batch[idx] = { dataUrl: e.target.result, fileName: file.name };
        remaining--;
        if (remaining === 0) {
          room.photos.push(...batch);
          this._renderGalleryPreview(tid);
        }
      };
      reader.readAsDataURL(file);
    });

    // Clear so same files can be picked again
    inputEl.value = '';
  },

  _renderGalleryPreview(tid) {
    const room = this._rooms.find(r => r.tid === tid);
    const container = _el(`gallery-prev-${tid}`);
    if (!container || !room) return;
    if (!room.photos.length) { container.innerHTML = ''; return; }
    container.innerHTML = room.photos.map((ph, i) => `
      <div class="gallery-thumb-wrap" title="${_esc(ph.fileName)}">
        <img src="${ph.dataUrl}" class="gallery-thumb" alt="${_esc(ph.fileName)}" />
        <button class="gallery-thumb-remove"
                onclick="App.removeGalleryPhoto('${tid}',${i})"
                title="Remove">✕</button>
      </div>`).join('');
  },

  removeGalleryPhoto(tid, index) {
    const room = this._rooms.find(r => r.tid === tid);
    if (!room) return;
    room.photos.splice(index, 1);
    this._renderGalleryPreview(tid);
  },

  /* ── EDIT PROPERTY ─────────────────────────────────────────────── */
  openEdit(id) {
    const p = this.state.properties.find(x => x.id === id);
    if (!p) return;

    this._editCover        = p.coverImage || null;
    _el('ef-id').value     = p.id;
    _el('ef-name').value   = p.name        || '';
    _el('ef-price').value  = p.price       || '';
    _el('ef-location').value = p.location  || '';
    _el('ef-beds').value   = p.bedrooms    || '';
    _el('ef-baths').value  = p.bathrooms   || '';
    _el('ef-sqft').value   = p.sqft        || '';
    _el('ef-desc').value   = p.description || '';
    _el('ef-cover').value  = '';

    const prev = _el('edit-cover-preview');
    if (p.coverImage) { prev.src = p.coverImage; prev.style.display = 'block'; }
    else              { prev.style.display = 'none'; prev.src = ''; }

    this._openModal('edit');
  },

  saveEdit() {
    const id   = _el('ef-id').value;
    const name = (_el('ef-name').value || '').trim();
    if (!name) { this.toast('Property name is required.', 'error'); return; }

    const idx = this.state.properties.findIndex(x => x.id === id);
    if (idx === -1) return;

    this.state.properties[idx] = {
      ...this.state.properties[idx],
      name,
      price:       (_el('ef-price').value    || '').trim(),
      location:    (_el('ef-location').value || '').trim(),
      bedrooms:    parseInt(_el('ef-beds').value)  || 0,
      bathrooms:   parseInt(_el('ef-baths').value) || 0,
      sqft:        parseInt(_el('ef-sqft').value)  || 0,
      description: (_el('ef-desc').value    || '').trim(),
      coverImage:  this._editCover,
      updatedAt:   Date.now(),
    };

    this._save();
    this._render();
    this.closeModal('edit');
    this.toast(`"${name}" updated.`, 'success');
  },

  /* ── DELETE ────────────────────────────────────────────────────── */
  openConfirmDelete(id) {
    const p = this.state.properties.find(x => x.id === id);
    if (!p) return;
    _el('confirm-msg').textContent = `"${p.name}" will be permanently removed.`;
    _el('confirm-dialog').classList.add('active');
    _el('overlay').classList.add('active');

    const btn   = _el('confirm-ok-btn');
    const fresh = btn.cloneNode(true);
    btn.parentNode.replaceChild(fresh, btn);
    fresh.addEventListener('click', () => this._doDelete(id));
  },

  _doDelete(id) {
    const p    = this.state.properties.find(x => x.id === id);
    const name = p ? p.name : 'Property';
    this.state.properties = this.state.properties.filter(x => x.id !== id);
    this._save();
    this._render();
    this.cancelConfirm();
    this.toast(`"${name}" deleted.`, 'success');
  },

  cancelConfirm() {
    _el('confirm-dialog').classList.remove('active');
    if (!document.querySelectorAll('.modal.active').length) {
      _el('overlay').classList.remove('active');
    }
  },

  /* ── SEARCH / SORT ─────────────────────────────────────────────── */
  onSearch(val) {
    this.state.query = val;
    this._renderGrid();
  },

  clearSearch() {
    this.state.query = '';
    _el('search-input').value = '';
    this._renderGrid();
  },

  cycleSort() {
    const modes  = ['newest','oldest','name','price-hi','price-lo'];
    const labels = { newest:'Newest', oldest:'Oldest', name:'Name A–Z', 'price-hi':'Price ↓', 'price-lo':'Price ↑' };
    const next   = modes[(modes.indexOf(this.state.sort) + 1) % modes.length];
    this.state.sort = next;
    _el('sort-label').textContent = labels[next];
    this._renderGrid();
  },

  /* ── MODAL HELPERS ─────────────────────────────────────────────── */
  _openModal(name) {
    _el(`modal-${name}`).classList.add('active');
    _el('overlay').classList.add('active');
  },

  closeModal(name) {
    _el(`modal-${name}`).classList.remove('active');
    if (!document.querySelectorAll('.modal.active').length) {
      _el('overlay').classList.remove('active');
    }
  },

  _closeAll() {
    document.querySelectorAll('.modal.active').forEach(m => m.classList.remove('active'));
    _el('confirm-dialog').classList.remove('active');
    _el('overlay').classList.remove('active');
  },

  onOverlayClick() { this._closeAll(); },

  /* ── TOAST ─────────────────────────────────────────────────────── */
  toast(msg, type = 'success') {
    const el = _el('toast');
    _el('toast-icon').className   = `toast-icon-${type}`;
    _el('toast-icon').textContent = type === 'success' ? '✓' : '✕';
    _el('toast-msg').textContent  = msg;
    el.className = 'show';
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => { el.className = ''; }, 3200);
  },

  /* ── PROPERTY DETAIL ───────────────────────────────────────────── */
  openDetail(id) {
    const p = this.state.properties.find(x => x.id === id);
    if (!p) return;
    this._detailProp = p;

    _el('screen-dashboard').classList.remove('active');
    _el('screen-detail').classList.add('active');
    _el('header-search').style.display  = 'none';
    _el('header-sort').style.display    = 'none';
    _el('header-new-btn').style.display = 'none';

    _el('detail-page-title').textContent = p.name;

    if (this._pannellumViewer) {
      try { this._pannellumViewer.destroy(); } catch(e) {}
      this._pannellumViewer = null;
    }

    this._renderDetailMeta(p);
    // Delay init so screen is visible before Pannellum measures the container
    setTimeout(() => this._initTour(p), 80);
    window.scrollTo(0, 0);
  },

  goBackFromDetail() {
    this._isTransitioning = false;
    const fadeEl = _el('pano-fade-overlay');
    if (fadeEl) { fadeEl.style.opacity = '0'; fadeEl.style.pointerEvents = 'none'; }
    if (this._pannellumViewer) {
      try { this._pannellumViewer.destroy(); } catch(e) {}
      this._pannellumViewer = null;
    }
    _el('screen-detail').classList.remove('active');
    _el('screen-dashboard').classList.add('active');
    _el('header-search').style.display  = '';
    _el('header-sort').style.display    = '';
    _el('header-new-btn').style.display = '';
    window.scrollTo(0, 0);
  },

  _renderDetailMeta(p) {
    const items = [];
    if (p.price)     items.push(['Price',     _esc(p.price)]);
    if (p.location)  items.push(['Location',  _esc(p.location)]);
    if (p.bedrooms)  items.push(['Bedrooms',  p.bedrooms]);
    if (p.bathrooms) items.push(['Bathrooms', p.bathrooms]);
    if (p.sqft)      items.push(['Sqft',      Number(p.sqft).toLocaleString() + ' ft²']);

    _el('detail-meta-grid').innerHTML = items.map(([label, val]) => `
      <div class="detail-meta-item">
        <div class="detail-meta-label">${label}</div>
        <div class="detail-meta-value">${val}</div>
      </div>`).join('');

    const desc = _el('detail-description');
    if (p.description) {
      desc.textContent  = p.description;
      desc.style.display = '';
    } else {
      desc.style.display = 'none';
    }
  },

  _initTour(p) {
    const tourRooms = (p.rooms || []).filter(r => r.panoramas && r.panoramas.length);
    const selEl     = _el('room-selector-bar');
    const noTourEl  = _el('detail-no-tour');
    const panoEl    = _el('pano-viewer');

    if (!tourRooms.length) {
      panoEl.style.display   = 'none';
      selEl.style.display    = 'none';
      noTourEl.style.display = 'flex';
      this._clearDetailGallery();
      return;
    }

    panoEl.style.display   = '';
    noTourEl.style.display = 'none';
    selEl.style.display    = tourRooms.length > 1 ? 'flex' : 'none';

    selEl.innerHTML = tourRooms.map((r, i) => `
      <button class="room-pill" id="rpill-${r.id}" onclick="App._switchRoom('${r.id}')">
        ${_esc(r.name || `Room ${i + 1}`)}
      </button>`).join('');

    // Build multi-scene Pannellum config — custom hotspot type so clicks go through _switchRoom
    const scenes = {};
    tourRooms.forEach((room, idx) => {
      const hotSpots = [];
      if (idx < tourRooms.length - 1) {
        const nextId = tourRooms[idx + 1].id;
        hotSpots.push({
          pitch: -8, yaw: 60,
          type: 'custom',
          text: tourRooms[idx + 1].name || `Room ${idx + 2}`,
          cssClass: 'hs-arrow-next',
          clickHandlerFunc: (e, args) => { App._switchRoom(args.id); },
          clickHandlerArgs: { id: nextId },
        });
      }
      if (idx > 0) {
        const prevId = tourRooms[idx - 1].id;
        hotSpots.push({
          pitch: -8, yaw: 300,
          type: 'custom',
          text: tourRooms[idx - 1].name || `Room ${idx}`,
          cssClass: 'hs-arrow-prev',
          clickHandlerFunc: (e, args) => { App._switchRoom(args.id); },
          clickHandlerArgs: { id: prevId },
        });
      }
      scenes[room.id] = {
        type:     'equirectangular',
        panorama: room.panoramas[0].dataUrl,
        preview:  room.panoramas[0].dataUrl,
        title:    room.name || `Room ${idx + 1}`,
        pitch:    -90,
        hotSpots,
      };
    });

    const firstId = tourRooms[0].id;
    this._isTransitioning = false;

    try {
      this._pannellumViewer = pannellum.viewer('pano-viewer', {
        default: {
          firstScene:         firstId,
          sceneFadeDuration:  0,
          autoLoad:           true,
          autoRotate:         -0.07,
          compass:            false,
          showZoomCtrl:       false,
          showFullscreenCtrl: false,
          showControls:       false,
          minHfov:            70,
          maxHfov:            110,
          hfov:               170,
          friction:           0.15,
        },
        scenes,
      });

      this._pannellumViewer.on('load', () => {
        this._flyIn(this._pannellumViewer);
      });

      this._pannellumViewer.on('scenechange', id => {
        this._setActiveRoom(id, this._detailProp);
      });
    } catch(e) {
      console.warn('Pannellum init error:', e);
    }

    this._setActiveRoom(firstId, p);
  },

  _flyIn(viewer) {
    if (!viewer) return;
    const s0 = 170, e0 = 70, sp = -90, ep = 0, dur = 700;
    let t0 = null;
    const ease = t => 1 - Math.pow(1 - t, 3);
    const step = ts => {
      if (!t0) t0 = ts;
      const t = Math.min((ts - t0) / dur, 1);
      const e = ease(t);
      try {
        viewer.setHfov(s0 + (e0 - s0) * e, false);
        viewer.setPitch(sp + (ep - sp) * e, false);
      } catch(_) {}
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  },

  _switchRoom(roomId) {
    if (this._isTransitioning || roomId === this._activeRoomId) return;
    if (!this._pannellumViewer) {
      this._setActiveRoom(roomId, this._detailProp);
      return;
    }

    this._isTransitioning = true;
    const overlay = _el('pano-fade-overlay');

    // Fade to black over 1 second
    overlay.style.transition   = 'opacity 1s ease';
    overlay.style.opacity      = '1';
    overlay.style.pointerEvents = 'auto';

    setTimeout(() => {
      // Invisible now — switch scene
      try { this._pannellumViewer.loadScene(roomId); } catch(e) {}
      this._setActiveRoom(roomId, this._detailProp);

      setTimeout(() => {
        // Reset to bird's-eye before revealing
        try {
          this._pannellumViewer.setHfov(170, false);
          this._pannellumViewer.setPitch(-90, false);
        } catch(e) {}

        // Fade from black over 1 second + fly-in simultaneously
        overlay.style.transition   = 'opacity 1s ease';
        overlay.style.opacity      = '0';
        this._flyIn(this._pannellumViewer);

        setTimeout(() => {
          overlay.style.pointerEvents = 'none';
          this._isTransitioning = false;
        }, 1000);
      }, 60);
    }, 1000);
  },

  _setActiveRoom(roomId, p) {
    this._activeRoomId = roomId;
    document.querySelectorAll('.room-pill').forEach(pill => {
      pill.classList.toggle('active', pill.id === `rpill-${roomId}`);
    });
    const room = (p.rooms || []).find(r => r.id === roomId);

    const nameEl = _el('room-name-overlay');
    if (nameEl) nameEl.textContent = room ? (room.name || '') : '';

    this._renderDetailGallery(room);
  },

  _renderDetailGallery(room) {
    const grid   = _el('detail-gallery-grid');
    const empty  = _el('detail-gallery-empty');
    const label  = _el('detail-gallery-room-label');

    label.textContent = room ? (room.name || '') : '';

    if (!room || !room.photos || !room.photos.length) {
      grid.innerHTML       = '';
      empty.style.display  = '';
      this._detailGalleryPhotos = [];
      return;
    }

    empty.style.display = 'none';
    this._detailGalleryPhotos = room.photos;
    grid.innerHTML = room.photos.map((ph, i) => `
      <div class="detail-gallery-item" onclick="App.openLightbox(${i})">
        <img src="${ph.dataUrl}" alt="${_esc(ph.fileName || '')}" loading="lazy" />
      </div>`).join('');
  },

  _clearDetailGallery() {
    _el('detail-gallery-grid').innerHTML = '';
    _el('detail-gallery-empty').style.display = '';
    _el('detail-gallery-room-label').textContent = '';
    this._detailGalleryPhotos = [];
  },

  exportProperty() {
    if (!this._detailProp) return;
    _el('export-prop-name').textContent = this._detailProp.name;
    this._openModal('export');
  },

  async downloadOfflinePackage() {
    const p = this._detailProp;
    if (!p) return;

    const btn      = _el('export-opt-download');
    const origHTML = btn.innerHTML;
    btn.disabled   = true;
    btn.innerHTML  = `<div class="export-loading-row">
      <div class="export-spinner"></div>
      <span style="font-size:.875rem;color:var(--text-muted)">Building package…</span>
    </div>`;

    try {
      const [jsText, cssText] = await Promise.all([
        fetch('assets/libs/pannellum.js').then(r => { if (!r.ok) throw new Error('JS fetch failed'); return r.text(); }),
        fetch('assets/libs/pannellum.css').then(r => { if (!r.ok) throw new Error('CSS fetch failed'); return r.text(); }),
      ]);

      const html = this._buildTourHTML(p, cssText, jsText);

      const zip  = new JSZip();
      zip.file('index.html', html);
      const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });

      const slug = (p.name || 'Property')
        .replace(/[^a-z0-9\s]/gi, '')
        .trim()
        .replace(/\s+/g, '-') || 'Property';
      saveAs(blob, `${slug}-Tour.zip`);

      this.closeModal('export');
      this.toast(`"${p.name}" offline package downloaded!`, 'success');

    } catch (err) {
      console.error('Export error:', err);
      this.toast('Export failed — check your internet connection and try again.', 'error');
    } finally {
      btn.disabled  = false;
      btn.innerHTML = origHTML;
    }
  },

  _buildTourHTML(p, pannellumCss, pannellumJs) {
    const esc      = s => (s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const safeJson = obj => JSON.stringify(obj).replace(/<\/script/gi, '<\\/script');

    const tourRooms = (p.rooms || []).filter(r => r.panoramas && r.panoramas.length);
    const hasTour   = tourRooms.length > 0;
    const firstId   = hasTour ? tourRooms[0].id : null;

    const galleryByRoom = {};
    (p.rooms || []).forEach(r => { if (r.photos && r.photos.length) galleryByRoom[r.id] = r.photos; });

    const panoByRoom = {};
    tourRooms.forEach(r => { panoByRoom[r.id] = r.panoramas[0].dataUrl; });

    const tourData = {
      firstId,
      rooms: tourRooms.map(r => ({ id: r.id, name: r.name || '' })),
      galleryByRoom,
      panoByRoom,
    };

    const metaRows = [];
    if (p.price)     metaRows.push(['Price',     p.price]);
    if (p.location)  metaRows.push(['Location',  p.location]);
    if (p.bedrooms)  metaRows.push(['Bedrooms',  String(p.bedrooms)]);
    if (p.bathrooms) metaRows.push(['Bathrooms', String(p.bathrooms)]);
    if (p.sqft)      metaRows.push(['Sqft',      Number(p.sqft).toLocaleString() + ' ft²']);

    const metaHtml = metaRows.map(([k, v]) => `
      <div class="meta-item"><div class="meta-label">${esc(k)}</div><div class="meta-value">${esc(v)}</div></div>`).join('');

    const roomBarHtml = tourRooms.length > 1
      ? `<div class="room-bar" id="room-bar">${tourRooms.map((r, i) =>
          `<button class="room-pill${i === 0 ? ' active' : ''}" data-id="${esc(r.id)}" onclick="switchRoom('${esc(r.id)}')">${esc(r.name || `Room ${i + 1}`)}</button>`
        ).join('')}</div>`
      : '';

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no">
<title>${esc(p.name)} — Virtual Tour</title>
<style>
${pannellumCss}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth}
::-webkit-scrollbar{width:5px}
::-webkit-scrollbar-track{background:transparent}
::-webkit-scrollbar-thumb{background:#2e2e2e;border-radius:3px}
body{background:#111;color:#f2f2f2;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;-webkit-font-smoothing:antialiased;overflow-x:hidden}

/* Header */
.tour-header{height:58px;display:flex;align-items:center;padding:0 1.5rem;background:rgba(17,17,17,.98);border-bottom:1px solid #282828;position:sticky;top:0;z-index:30;flex-shrink:0}
.hbrand{display:flex;align-items:center;gap:12px}
.logo-ring{width:36px;height:36px;border-radius:50%;border:1.5px solid #d4a853;background:rgba(212,168,83,.07);display:flex;align-items:center;justify-content:center;flex-shrink:0}
.brand-title{font-size:.98rem;font-weight:700}

/* Tour container — fills viewport below header */
.tour-container{position:relative;height:calc(100vh - 58px);background:#050505;overflow:hidden}
#pano-viewer{width:100%;height:100%}

/* Cross-dissolve overlay */
#pano-fade-overlay{position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;z-index:20;will-change:opacity}

/* Room name — top-left gold */
#room-name-overlay{position:absolute;top:1rem;left:1.1rem;z-index:15;color:#d4a853;font-size:.8rem;font-weight:700;letter-spacing:.07em;text-transform:uppercase;text-shadow:0 1px 8px rgba(0,0,0,.95),0 0 24px rgba(0,0,0,.6);pointer-events:none;max-width:calc(100% - 2.2rem);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}

/* Room bar — bottom of tour container */
.room-bar{position:absolute;bottom:0;left:0;right:0;z-index:10;display:flex;align-items:center;gap:6px;padding:.9rem 1.5rem .75rem;overflow-x:auto;scrollbar-width:none;background:linear-gradient(to top,rgba(0,0,0,.68) 0%,transparent 100%)}
.room-bar::-webkit-scrollbar{display:none}
.room-pill{flex-shrink:0;padding:.28rem .8rem;border-radius:20px;border:1px solid rgba(255,255,255,.18);background:rgba(0,0,0,.45);color:#aaa;font-size:.78rem;font-weight:600;font-family:inherit;cursor:pointer;transition:all .15s;white-space:nowrap;backdrop-filter:blur(4px)}
.room-pill:hover{border-color:#d4a853;color:#f2f2f2}
.room-pill.active{background:#d4a853;color:#0c0c0c;border-color:#d4a853}

/* No-tour */
.no-tour{display:flex;align-items:center;justify-content:center;height:100%;font-size:.85rem;color:#333}

/* Hotspot arrow overrides */
.pnlm-hotspot-base.hs-arrow-next,.pnlm-hotspot-base.hs-arrow-prev{width:40px!important;height:40px!important;border-radius:50%!important;background:rgba(212,168,83,.18)!important;border:2px solid rgba(212,168,83,.65)!important;cursor:pointer!important;transition:background .15s,transform .15s}
.pnlm-hotspot-base.hs-arrow-next:hover,.pnlm-hotspot-base.hs-arrow-prev:hover{background:rgba(212,168,83,.42)!important;border-color:#d4a853!important;transform:scale(1.12)}
.pnlm-hotspot-base.hs-arrow-next::after{content:'';position:absolute;top:50%;left:50%;width:0;height:0;border:7px solid transparent;border-left:11px solid rgba(212,168,83,.9);transform:translate(-30%,-50%)}
.pnlm-hotspot-base.hs-arrow-prev::after{content:'';position:absolute;top:50%;left:50%;width:0;height:0;border:7px solid transparent;border-right:11px solid rgba(212,168,83,.9);transform:translate(-70%,-50%)}
div.pnlm-tooltip span{background:rgba(0,0,0,.85)!important;color:#d4a853!important;font-weight:600!important;font-size:.72rem!important;border-radius:6px!important;padding:4px 10px!important;white-space:nowrap}

/* Scrollable content */
.detail-content{max-width:960px;margin:0 auto;padding:2rem 2.5rem 5rem}
.detail-section{background:#1a1a1a;border:1px solid #282828;border-radius:12px;padding:1.75rem;margin-bottom:1.5rem}
.section-heading{font-size:.68rem;font-weight:700;color:#d4a853;text-transform:uppercase;letter-spacing:.14em;margin-bottom:1.25rem;display:flex;align-items:center;gap:10px}
.section-heading::after{content:'';flex:1;height:1px;background:#282828}
.meta-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:.8rem;margin-bottom:1.25rem}
.meta-item{background:rgba(0,0,0,.25);border:1px solid #282828;border-radius:9px;padding:.75rem 1rem}
.meta-label{font-size:.63rem;font-weight:700;color:#888;text-transform:uppercase;letter-spacing:.1em;margin-bottom:4px}
.meta-value{font-size:1rem;font-weight:700;color:#f2f2f2}
.description{font-size:.875rem;color:#888;line-height:1.75}
.gal-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:1rem}
.gal-label{font-size:.74rem;color:#888;background:#202020;border:1px solid #282828;border-radius:5px;padding:2px 10px}
.gal-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(165px,1fr));gap:8px}
.gal-item{aspect-ratio:4/3;border-radius:8px;overflow:hidden;border:1px solid #282828;cursor:zoom-in;transition:transform .18s,border-color .18s}
.gal-item:hover{transform:scale(1.025);border-color:rgba(212,168,83,.45)}
.gal-item img{width:100%;height:100%;object-fit:cover;display:block}
.gal-empty{display:flex;align-items:center;justify-content:center;padding:2.5rem 1rem;border:1.5px dashed #282828;border-radius:8px;font-size:.78rem;color:#333;text-align:center}

/* Lightbox */
#lightbox{position:fixed;inset:0;background:rgba(0,0,0,.94);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);z-index:500;display:none;align-items:center;justify-content:center;cursor:zoom-out}
#lightbox.active{display:flex}
#lightbox-img{max-width:92vw;max-height:90vh;object-fit:contain;border-radius:8px;box-shadow:0 28px 80px rgba(0,0,0,.85);user-select:none;pointer-events:none}

@media(max-width:640px){
  .tour-container{height:56vw;min-height:240px}
  .tour-header{padding:0 1rem}
  .room-bar{padding:.6rem 1rem .5rem}
  .detail-content{padding:1rem 1.1rem 2.5rem}
  .detail-section{padding:1.25rem 1.1rem}
  .meta-grid{grid-template-columns:1fr 1fr}
  .gal-grid{grid-template-columns:repeat(auto-fill,minmax(110px,1fr))}
}
</style>
</head>
<body>

<header class="tour-header">
  <div class="hbrand">
    <div class="logo-ring">
      <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="#d4a853" stroke-width="1.7">
        <path stroke-linecap="round" stroke-linejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/>
      </svg>
    </div>
    <div class="brand-title">${esc(p.name)}</div>
  </div>
</header>

<div class="tour-container">
  ${hasTour ? `<div id="pano-viewer"></div>` : `<div class="no-tour">No 360&deg; panoramas available.</div>`}
  <div id="pano-fade-overlay"></div>
  <div id="room-name-overlay"></div>
  ${roomBarHtml}
</div>

<div class="detail-content">
  ${metaRows.length ? `
  <div class="detail-section">
    <div class="section-heading">Property Details</div>
    <div class="meta-grid">${metaHtml}</div>
    ${p.description ? `<p class="description">${esc(p.description)}</p>` : ''}
  </div>` : ''}
  <div class="detail-section">
    <div class="gal-head">
      <div class="section-heading" style="margin-bottom:0">Gallery</div>
      <span class="gal-label" id="gal-label"></span>
    </div>
    <div class="gal-grid" id="gal-grid"></div>
    <div class="gal-empty" id="gal-empty" style="display:none">No photos for this room</div>
  </div>
</div>

<div id="lightbox" onclick="closeLb()"><img id="lightbox-img" alt="" /></div>

<script>
${pannellumJs}
</script>
<script>
var TD = ${safeJson(tourData)};
var GP = [];
var _v;
var _trans = false;

function esc(s){return(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}

function flyIn(v){
  if(!v)return;
  var s0=170,e0=70,sp=-90,ep=0,dur=700,t0=null;
  function ease(t){return 1-Math.pow(1-t,3);}
  function step(ts){
    if(!t0)t0=ts;
    var t=Math.min((ts-t0)/dur,1),e=ease(t);
    try{v.setHfov(s0+(e0-s0)*e,false);v.setPitch(sp+(ep-sp)*e,false);}catch(_){}
    if(t<1)requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function switchRoom(id){
  if(_trans||id===TD.currentId)return;
  _trans=true;
  var ov=document.getElementById('pano-fade-overlay');
  ov.style.transition='opacity 1s ease';ov.style.opacity='1';ov.style.pointerEvents='auto';
  setTimeout(function(){
    if(_v){try{_v.loadScene(id);}catch(_){}}
    setRoom(id);
    setTimeout(function(){
      try{_v.setHfov(170,false);_v.setPitch(-90,false);}catch(_){}
      ov.style.transition='opacity 1s ease';ov.style.opacity='0';
      flyIn(_v);
      setTimeout(function(){ov.style.pointerEvents='none';_trans=false;},1000);
    },60);
  },1000);
}

function setRoom(id){
  TD.currentId=id;
  document.querySelectorAll('.room-pill').forEach(function(btn){btn.classList.toggle('active',btn.dataset.id===id);});
  var room=TD.rooms.find(function(r){return r.id===id;});
  var nameEl=document.getElementById('room-name-overlay');
  if(nameEl)nameEl.textContent=room?(room.name||''):'';
  renderGallery(TD.galleryByRoom[id]||[],room?(room.name||''):'');
}

function renderGallery(photos,roomName){
  var grid=document.getElementById('gal-grid'),empty=document.getElementById('gal-empty'),lbl=document.getElementById('gal-label');
  lbl.textContent=roomName;GP=photos;
  if(!photos||!photos.length){grid.innerHTML='';empty.style.display='flex';return;}
  empty.style.display='none';
  grid.innerHTML=photos.map(function(ph,i){
    return '<div class="gal-item" onclick="openLb('+i+')"><img src="'+ph.dataUrl+'" alt="'+esc(ph.fileName||'')+'" loading="lazy"></div>';
  }).join('');
}

function openLb(i){var ph=GP[i];if(!ph)return;document.getElementById('lightbox-img').src=ph.dataUrl;document.getElementById('lightbox').classList.add('active');}
function closeLb(){var lb=document.getElementById('lightbox');lb.classList.remove('active');setTimeout(function(){document.getElementById('lightbox-img').src='';},300);}
document.addEventListener('keydown',function(e){if(e.key==='Escape')closeLb();});

${hasTour ? `
(function(){
  var scenes={};
  TD.rooms.forEach(function(room,idx){
    var hs=[];
    if(idx<TD.rooms.length-1){
      (function(nid,nm){
        hs.push({pitch:-8,yaw:60,type:'custom',text:nm,cssClass:'hs-arrow-next',
          clickHandlerFunc:function(e,a){switchRoom(a.id);},clickHandlerArgs:{id:nid}});
      })(TD.rooms[idx+1].id,TD.rooms[idx+1].name||'Room '+(idx+2));
    }
    if(idx>0){
      (function(pid,nm){
        hs.push({pitch:-8,yaw:300,type:'custom',text:nm,cssClass:'hs-arrow-prev',
          clickHandlerFunc:function(e,a){switchRoom(a.id);},clickHandlerArgs:{id:pid}});
      })(TD.rooms[idx-1].id,TD.rooms[idx-1].name||'Room '+idx);
    }
    scenes[room.id]={type:'equirectangular',panorama:TD.panoByRoom[room.id],preview:TD.panoByRoom[room.id],
      title:room.name||'',pitch:-90,hotSpots:hs};
  });
  _v=pannellum.viewer('pano-viewer',{
    default:{firstScene:TD.firstId,sceneFadeDuration:0,autoLoad:true,autoRotate:-0.07,
      compass:false,showZoomCtrl:false,showFullscreenCtrl:false,showControls:false,
      minHfov:70,maxHfov:110,hfov:170,friction:0.15},
    scenes:scenes
  });
  _v.on('load',function(){flyIn(_v);});
  _v.on('scenechange',function(id){setRoom(id);});
  setRoom(TD.firstId);
})();
` : ''}
</script>
</body>
</html>`;
  },

  /* ── LIGHTBOX ──────────────────────────────────────────────────── */
  openLightbox(idx) {
    const ph = this._detailGalleryPhotos[idx];
    if (!ph) return;
    const img = _el('lightbox-img');
    img.src = ph.dataUrl;
    img.alt = ph.fileName || '';
    _el('lightbox').classList.add('active');
  },

  closeLightbox() {
    const lb = _el('lightbox');
    if (!lb.classList.contains('active')) return;
    lb.classList.remove('active');
    setTimeout(() => { _el('lightbox-img').src = ''; }, 300);
  },
};

/* ── HELPERS ──────────────────────────────────────────────────────── */
function _el(id)  { return document.getElementById(id); }
function _lc(s)   { return (s || '').toLowerCase(); }
function _esc(s)  {
  return (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function _price(s) { return parseFloat((s||'').replace(/[^0-9.]/g,''))||0; }
function _uuid()  {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random()*16|0;
    return (c==='x' ? r : (r&0x3|0x8)).toString(16);
  });
}
function _fmtDate(ts) {
  if (!ts) return '';
  return new Date(ts).toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric' });
}
function _pill(iconSVG, text) {
  return `<span class="spec-pill">${iconSVG}${text}</span>`;
}

function _iconBed() {
  return `<svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
    <path stroke-linecap="round" stroke-linejoin="round" d="M3 10V6a1 1 0 011-1h16a1 1 0 011 1v4M3 10v8m18-8v8M3 14h18M7 10h4"/>
  </svg>`;
}
function _iconBath() {
  return `<svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
    <path stroke-linecap="round" stroke-linejoin="round" d="M4 12h16v2a6 6 0 01-12 0 6 6 0 01-4 0v-2zM6 12V5a2 2 0 014 0v1"/>
  </svg>`;
}
function _iconArea() {
  return `<svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
    <path stroke-linecap="round" stroke-linejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"/>
  </svg>`;
}
function _iconEdit() {
  return `<svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
    <path stroke-linecap="round" stroke-linejoin="round"
      d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
  </svg>`;
}
function _iconTrash() {
  return `<svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
    <path stroke-linecap="round" stroke-linejoin="round"
      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
  </svg>`;
}

/* ── BOOT ──────────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => App.init());
