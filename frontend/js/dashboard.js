(function () {
  if (!Auth.isLoggedIn()) {
    window.location.href = 'index.html';
    return;
  }

  // -------------------------------------------------------------- state --
  const state = {
    services: { items: [], meta: {}, page: 1, search: '', isActive: '' },
    bookings: { items: [], meta: {}, page: 1, search: '', status: '' },
    editingServiceId: null,
    statusTargetId: null,
    charts: {},
  };

  const user = Auth.user();
  if (user) {
    document.getElementById('userName').textContent = user.name;
    document.getElementById('userEmail').textContent = user.email;
    document.getElementById('userAvatar').textContent = user.name.slice(0, 2).toUpperCase();
  }
  document.getElementById('apiBaseInput').value = API.getBaseUrl();

  // ------------------------------------------------------------ toasts --
  function toast(message, type = 'info') {
    const stack = document.getElementById('toastStack');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `<span class="dot"></span><span>${escapeHtml(message)}</span>`;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity .3s';
      setTimeout(() => el.remove(), 300);
    }, 3600);
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = String(str ?? '');
    return div.innerHTML;
  }

  function money(n) {
    return `$${Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  function fmtDateTime(date, time) {
    try {
      const d = new Date(`${date}T${time}:00`);
      return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) + ' · ' + time;
    } catch (_) {
      return `${date} ${time}`;
    }
  }

  // ------------------------------------------------------------- nav ----
  const views = document.querySelectorAll('.view');
  const navLinks = document.querySelectorAll('.nav-link');
  const pageTitle = document.getElementById('pageTitle');
  const pageCrumb = document.getElementById('pageCrumb');

  const viewMeta = {
    overview: ['Overview', 'Real-time snapshot of your booking business'],
    services: ['Services', 'Create and manage your bookable services'],
    bookings: ['Bookings', 'Track and update customer bookings'],
    settings: ['API Connection', 'Configure where this dashboard sends requests'],
  };

  function switchView(name) {
    views.forEach((v) => v.classList.toggle('active', v.id === `view-${name}`));
    navLinks.forEach((l) => l.classList.toggle('active', l.dataset.view === name));
    const meta = viewMeta[name] || ['', ''];
    pageTitle.textContent = meta[0];
    pageCrumb.textContent = meta[1];

    if (name === 'overview') loadOverview();
    if (name === 'services') loadServices();
    if (name === 'bookings') loadBookings();
  }

  navLinks.forEach((link) => {
    link.addEventListener('click', () => switchView(link.dataset.view));
  });
  document.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.nav));
  });

  document.getElementById('logoutBtn').addEventListener('click', () => Auth.logout());

  document.getElementById('saveApiBase').addEventListener('click', () => {
    const val = document.getElementById('apiBaseInput').value.trim();
    if (val) {
      API.setBaseUrl(val);
      toast('API base URL saved. Reloading…', 'ok');
      setTimeout(() => window.location.reload(), 700);
    }
  });

  // --------------------------------------------------------- modals -----
  function openModal(id) { document.getElementById(id).classList.add('show'); }
  function closeModal(id) { document.getElementById(id).classList.remove('show'); }
  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.close));
  });
  document.querySelectorAll('.modal-overlay').forEach((overlay) => {
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.classList.remove('show'); });
  });

  // =============================================================
  //  OVERVIEW
  // =============================================================
  async function loadOverview() {
    try {
      console.log('loadOverview: initializing...');
      console.log('Chart constructor type:', typeof Chart);
      const [servicesRes, bookingsRes] = await Promise.all([
        API.listServices({ page: 1, limit: 100 }),
        API.listBookings({ page: 1, limit: 100 }),
      ]);

      const services = servicesRes.items;
      const bookings = bookingsRes.items;

      const activeServices = services.filter((s) => s.isActive).length;
      const pending = bookings.filter((b) => b.status === 'PENDING').length;
      const confirmed = bookings.filter((b) => b.status === 'CONFIRMED').length;
      const completed = bookings.filter((b) => b.status === 'COMPLETED').length;
      const cancelled = bookings.filter((b) => b.status === 'CANCELLED').length;

      const revenue = bookings
        .filter((b) => b.status === 'CONFIRMED' || b.status === 'COMPLETED')
        .reduce((sum, b) => sum + Number((b.service && b.service.price) || 0), 0);

      document.getElementById('kpiTotalBookings').textContent = bookings.length;
      document.getElementById('kpiActiveServices').textContent = activeServices;
      document.getElementById('kpiPending').textContent = pending;
      document.getElementById('kpiRevenue').textContent = money(revenue);

      document.getElementById('trendBookings').textContent = `${bookings.length} total`;
      document.getElementById('trendServices').textContent = `${services.length} total`;
      document.getElementById('trendPending').textContent = pending > 0 ? `${pending} waiting` : 'All clear';
      document.getElementById('trendPending').className = `kpi-trend ${pending > 0 ? 'down' : 'up'}`;
      document.getElementById('trendRevenue').textContent = `${confirmed + completed} paid bookings`;

      // Utilization ring
      const total = bookings.length || 1;
      const utilized = confirmed + completed;
      const pct = Math.round((utilized / total) * 100);
      const circumference = 2 * Math.PI * 56;
      const ring = document.getElementById('utilRing');
      ring.setAttribute('stroke-dasharray', circumference.toFixed(1));
      requestAnimationFrame(() => {
        ring.style.strokeDashoffset = (circumference * (1 - pct / 100)).toFixed(1);
      });
      document.getElementById('utilPct').textContent = `${pct}%`;
      document.getElementById('factConfirmed').textContent = confirmed;
      document.getElementById('factCompleted').textContent = completed;
      document.getElementById('factCancelled').textContent = cancelled;

      console.log('Rendering charts...');
      renderTrendChart(bookings);
      renderStatusChart({ pending: pending, confirmed: confirmed, completed: completed, cancelled: cancelled });
      renderRecentBookings(bookings.slice(0, 5));
      console.log('loadOverview: completed successfully.');
    } catch (err) {
      console.error('loadOverview failed:', err);
      toast(err.message, 'err');
    }
  }

  function renderTrendChart(bookings) {
    const days = [];
    const counts = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      days.push(d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }));
      counts.push(bookings.filter((b) => b.bookingDate === key).length);
    }

    const ctx = document.getElementById('trendChart');
    if (state.charts.trend) state.charts.trend.destroy();

    const gradient = ctx.getContext('2d').createLinearGradient(0, 0, 0, 160);
    gradient.addColorStop(0, 'rgba(99,102,241,0.35)');
    gradient.addColorStop(1, 'rgba(99,102,241,0)');

    state.charts.trend = new Chart(ctx, {
      type: 'line',
      data: {
        labels: days,
        datasets: [{
          data: counts,
          borderColor: '#818cf8',
          backgroundColor: gradient,
          fill: true,
          tension: 0.4,
          pointRadius: 0,
          pointHoverRadius: 5,
          pointBackgroundColor: '#22d3ee',
          borderWidth: 2.5,
        }],
      },
      options: {
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#5b6478', font: { size: 10 } } },
          y: { beginAtZero: true, ticks: { color: '#5b6478', stepSize: 1, font: { size: 10 } }, grid: { color: 'rgba(148,163,184,0.08)' } },
        },
        maintainAspectRatio: false,
      },
    });
  }

  function renderStatusChart(counts) {
    const ctx = document.getElementById('statusChart');
    if (state.charts.status) state.charts.status.destroy();

    const data = [counts.pending, counts.confirmed, counts.completed, counts.cancelled];
    const colors = ['#fbbf24', '#22d3ee', '#34d399', '#f87171'];
    const labels = ['Pending', 'Confirmed', 'Completed', 'Cancelled'];

    state.charts.status = new Chart(ctx, {
      type: 'doughnut',
      data: { labels: labels, datasets: [{ data: data, backgroundColor: colors, borderWidth: 0, hoverOffset: 6 }] },
      options: {
        cutout: '72%',
        plugins: { legend: { display: false } },
        maintainAspectRatio: false,
      },
    });

    const legend = document.getElementById('statusLegend');
    legend.innerHTML = labels.map((l, i) =>
      `<div class="legend-item"><span class="legend-dot" style="background:${colors[i]}"></span>${l} · ${data[i]}</div>`
    ).join('');
  }

  function renderRecentBookings(bookings) {
    const wrap = document.getElementById('recentBookingsList');
    if (!bookings.length) {
      wrap.innerHTML = `<div class="empty-state" style="padding:30px 0;">No bookings yet</div>`;
      return;
    }
    wrap.innerHTML = bookings.map((b) => `
      <div style="display:flex; align-items:center; justify-content:space-between; padding:11px 0; border-top:1px solid var(--border);">
        <div style="min-width:0;">
          <div class="cell-strong" style="font-size:13px;">${escapeHtml(b.customerName)}</div>
          <div class="cell-muted">${escapeHtml((b.service && b.service.title) || 'Unknown service')} · ${fmtDateTime(b.bookingDate, b.bookingTime)}</div>
        </div>
        <span class="badge st-${b.status}">${b.status}</span>
      </div>
    `).join('');
  }

  // =============================================================
  //  SERVICES
  // =============================================================
  async function loadServices() {
    const tbody = document.getElementById('servicesTableBody');
    tbody.innerHTML = skeletonRows(6);
    try {
      const params = { page: state.services.page, limit: 8 };
      if (state.services.search) params.search = state.services.search;
      if (state.services.isActive !== '') params.isActive = state.services.isActive;

      const res = await API.listServices(params);
      state.services.items = res.items;
      state.services.meta = res.meta;
      renderServicesTable();
      renderPagination('servicesPagination', res.meta, function (p) { state.services.page = p; loadServices(); });
      populateServiceSelect();
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state">${escapeHtml(err.message)}</div></td></tr>`;
    }
  }

  function renderServicesTable() {
    const tbody = document.getElementById('servicesTableBody');
    if (!state.services.items.length) {
      tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state">No services found. Create your first one.</div></td></tr>`;
      return;
    }
    tbody.innerHTML = state.services.items.map((s) => `
      <tr>
        <td class="cell-strong">${escapeHtml(s.title)}</td>
        <td class="cell-muted" style="max-width:280px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(s.description)}</td>
        <td class="mono">${s.duration} min</td>
        <td class="mono">${money(s.price)}</td>
        <td><span class="badge ${s.isActive ? 'active-yes' : 'active-no'}">${s.isActive ? 'Active' : 'Inactive'}</span></td>
        <td>
          <div class="row-actions">
            <button class="icon-btn" title="Edit" data-edit-service="${s.id}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4 12.5-12.5z"/></svg>
            </button>
            <button class="icon-btn danger" title="Delete" data-delete-service="${s.id}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6h14z"/></svg>
            </button>
          </div>
        </td>
      </tr>
    `).join('');

    tbody.querySelectorAll('[data-edit-service]').forEach((btn) => {
      btn.addEventListener('click', () => openServiceModal(btn.dataset.editService));
    });
    tbody.querySelectorAll('[data-delete-service]').forEach((btn) => {
      btn.addEventListener('click', () => deleteService(btn.dataset.deleteService));
    });
  }

  function openServiceModal(id) {
    state.editingServiceId = id || null;
    const title = document.getElementById('serviceModalTitle');
    const form = document.getElementById('serviceForm');
    form.reset();
    document.getElementById('svcActive').checked = true;

    if (id) {
      const s = state.services.items.find((x) => x.id === id);
      title.textContent = 'Edit service';
      if (s) {
        document.getElementById('svcTitle').value = s.title;
        document.getElementById('svcDescription').value = s.description;
        document.getElementById('svcDuration').value = s.duration;
        document.getElementById('svcPrice').value = s.price;
        document.getElementById('svcActive').checked = !!s.isActive;
      }
    } else {
      title.textContent = 'New service';
    }
    openModal('serviceModalOverlay');
  }

  document.getElementById('btnNewService').addEventListener('click', () => openServiceModal(null));

  document.getElementById('serviceForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('serviceSubmitBtn');
    btn.disabled = true;
    const payload = {
      title: document.getElementById('svcTitle').value.trim(),
      description: document.getElementById('svcDescription').value.trim(),
      duration: Number(document.getElementById('svcDuration').value),
      price: Number(document.getElementById('svcPrice').value),
      isActive: document.getElementById('svcActive').checked,
    };
    try {
      if (state.editingServiceId) {
        await API.updateService(state.editingServiceId, payload);
        toast('Service updated', 'ok');
      } else {
        await API.createService(payload);
        toast('Service created', 'ok');
      }
      closeModal('serviceModalOverlay');
      loadServices();
    } catch (err) {
      toast(err.message, 'err');
    } finally {
      btn.disabled = false;
    }
  });

  async function deleteService(id) {
    if (!confirm('Delete this service? This cannot be undone.')) return;
    try {
      await API.deleteService(id);
      toast('Service deleted', 'ok');
      loadServices();
    } catch (err) {
      toast(err.message, 'err');
    }
  }

  document.getElementById('serviceSearch').addEventListener('input', debounce((e) => {
    state.services.search = e.target.value.trim();
    state.services.page = 1;
    loadServices();
  }, 350));
  document.getElementById('serviceActiveFilter').addEventListener('change', (e) => {
    state.services.isActive = e.target.value;
    state.services.page = 1;
    loadServices();
  });

  // =============================================================
  //  BOOKINGS
  // =============================================================
  async function loadBookings() {
    const tbody = document.getElementById('bookingsTableBody');
    tbody.innerHTML = skeletonRows(6);
    try {
      const params = { page: state.bookings.page, limit: 8 };
      if (state.bookings.search) params.search = state.bookings.search;
      if (state.bookings.status) params.status = state.bookings.status;

      const res = await API.listBookings(params);
      state.bookings.items = res.items;
      state.bookings.meta = res.meta;
      renderBookingsTable();
      renderPagination('bookingsPagination', res.meta, function (p) { state.bookings.page = p; loadBookings(); });
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state">${escapeHtml(err.message)}</div></td></tr>`;
    }
  }

  function renderBookingsTable() {
    const tbody = document.getElementById('bookingsTableBody');
    if (!state.bookings.items.length) {
      tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state">No bookings found.</div></td></tr>`;
      return;
    }
    tbody.innerHTML = state.bookings.items.map((b) => `
      <tr>
        <td>
          <div class="cell-strong">${escapeHtml(b.customerName)}</div>
          <div class="cell-muted">${escapeHtml(b.customerEmail)} · ${escapeHtml(b.customerPhone)}</div>
        </td>
        <td>${escapeHtml((b.service && b.service.title) || '—')}</td>
        <td class="mono">${fmtDateTime(b.bookingDate, b.bookingTime)}</td>
        <td><span class="badge st-${b.status}">${b.status}</span></td>
        <td class="cell-muted" style="max-width:180px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(b.notes || '—')}</td>
        <td>
          <div class="row-actions">
            <button class="icon-btn" title="Update status" data-status="${b.id}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6L9 17l-5-5"/></svg>
            </button>
            <button class="icon-btn danger" title="Cancel booking" data-cancel="${b.id}" ${b.status === 'CANCELLED' || b.status === 'COMPLETED' ? 'disabled style="opacity:.35;cursor:not-allowed;"' : ''}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
            </button>
          </div>
        </td>
      </tr>
    `).join('');

    tbody.querySelectorAll('[data-status]').forEach((btn) => {
      btn.addEventListener('click', () => openStatusModal(btn.dataset.status));
    });
    tbody.querySelectorAll('[data-cancel]:not([disabled])').forEach((btn) => {
      btn.addEventListener('click', () => cancelBooking(btn.dataset.cancel));
    });
  }

  function openStatusModal(id) {
    state.statusTargetId = id;
    const booking = state.bookings.items.find((b) => b.id === id);
    if (booking) document.getElementById('statusSelect').value = booking.status;
    openModal('statusModalOverlay');
  }

  document.getElementById('statusSubmitBtn').addEventListener('click', async () => {
    const status = document.getElementById('statusSelect').value;
    try {
      await API.updateBookingStatus(state.statusTargetId, status);
      toast('Booking status updated', 'ok');
      closeModal('statusModalOverlay');
      loadBookings();
    } catch (err) {
      toast(err.message, 'err');
    }
  });

  async function cancelBooking(id) {
    if (!confirm('Cancel this booking?')) return;
    try {
      await API.cancelBooking(id);
      toast('Booking cancelled', 'ok');
      loadBookings();
    } catch (err) {
      toast(err.message, 'err');
    }
  }

  async function populateServiceSelect() {
    const select = document.getElementById('bkService');
    try {
      const res = await API.listServices({ page: 1, limit: 100, isActive: true });
      select.innerHTML = res.items.map((s) => `<option value="${s.id}">${escapeHtml(s.title)} (${money(s.price)})</option>`).join('');
    } catch (_) {
      select.innerHTML = `<option value="">No services available</option>`;
    }
  }

  document.getElementById('btnNewBooking').addEventListener('click', async () => {
    document.getElementById('bookingForm').reset();
    await populateServiceSelect();
    const dateInput = document.getElementById('bkDate');
    dateInput.min = new Date().toISOString().slice(0, 10);
    openModal('bookingModalOverlay');
  });

  document.getElementById('bookingForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('bookingSubmitBtn');
    btn.disabled = true;
    const payload = {
      customerName: document.getElementById('bkName').value.trim(),
      customerEmail: document.getElementById('bkEmail').value.trim(),
      customerPhone: document.getElementById('bkPhone').value.trim(),
      serviceId: document.getElementById('bkService').value,
      bookingDate: document.getElementById('bkDate').value,
      bookingTime: document.getElementById('bkTime').value,
      notes: document.getElementById('bkNotes').value.trim() || undefined,
    };
    try {
      await API.createBooking(payload);
      toast('Booking created', 'ok');
      closeModal('bookingModalOverlay');
      loadBookings();
    } catch (err) {
      toast(err.message, 'err');
    } finally {
      btn.disabled = false;
    }
  });

  document.getElementById('bookingSearch').addEventListener('input', debounce((e) => {
    state.bookings.search = e.target.value.trim();
    state.bookings.page = 1;
    loadBookings();
  }, 350));
  document.getElementById('bookingStatusFilter').addEventListener('change', (e) => {
    state.bookings.status = e.target.value;
    state.bookings.page = 1;
    loadBookings();
  });

  document.getElementById('globalSearch').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const val = e.target.value.trim();
      switchView('bookings');
      document.getElementById('bookingSearch').value = val;
      state.bookings.search = val;
      state.bookings.page = 1;
      loadBookings();
    }
  });

  // -------------------------------------------------------- helpers -----
  function skeletonRows(n) {
    return Array.from({ length: n }).map(() => `
      <tr><td colspan="6"><div class="skel" style="height:18px; width:100%;"></div></td></tr>
    `).join('');
  }

  function renderPagination(elId, meta, onPage) {
    const el = document.getElementById(elId);
    if (!meta || meta.totalPages <= 1) { el.innerHTML = ''; return; }
    const currentPage = meta.currentPage;
    const totalPages = meta.totalPages;
    const totalItems = meta.totalItems;
    let pages = '';
    const start = Math.max(1, currentPage - 2);
    const end = Math.min(totalPages, start + 4);
    for (let p = start; p <= end; p++) {
      pages += `<button class="page-btn ${p === currentPage ? 'active' : ''}" data-page="${p}">${p}</button>`;
    }
    el.innerHTML = `
      <div>${totalItems} total results</div>
      <div class="pages">
        <button class="page-btn" data-page="${currentPage - 1}" ${currentPage <= 1 ? 'disabled' : ''}>‹</button>
        ${pages}
        <button class="page-btn" data-page="${currentPage + 1}" ${currentPage >= totalPages ? 'disabled' : ''}>›</button>
      </div>
    `;
    el.querySelectorAll('[data-page]:not([disabled])').forEach((btn) => {
      btn.addEventListener('click', () => onPage(Number(btn.dataset.page)));
    });
  }

  function debounce(fn, ms) {
    let t;
    return function () {
      const args = arguments;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(null, args); }, ms);
    };
  }

  // ------------------------------------------------------------- init ---
  loadOverview();
})();
