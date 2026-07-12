/* ==========================================================================
   API Client — talks to the EN2H Booking Platform REST API
   ========================================================================== */
const API = (() => {
  // Change this if your API runs on a different host/port.
  const BASE_URL = window.localStorage.getItem('en2h_api_base') || 'https://booknest-7gf0.onrender.com/api/v1';

  function token() {
    return window.localStorage.getItem('en2h_token');
  }

  async function request(path, { method = 'GET', body, auth = false } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (auth) {
      const t = token();
      if (t) headers['Authorization'] = `Bearer ${t}`;
    }

    let res;
    try {
      res = await fetch(`${BASE_URL}${path}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch (err) {
      throw new Error(
        `Could not reach the API at ${BASE_URL}. Is the server running? (npm run start:dev)`,
      );
    }

    let json = null;
    try {
      json = await res.json();
    } catch (_) {
      // no body
    }

    if (!res.ok) {
      const msg = json && json.message
        ? Array.isArray(json.message) ? json.message.join(', ') : json.message
        : `Request failed with status ${res.status}`;
      throw new Error(msg);
    }

    return json ? json.data : null;
  }

  return {
    setBaseUrl(url) {
      window.localStorage.setItem('en2h_api_base', url);
    },
    getBaseUrl() {
      return BASE_URL;
    },
    // Auth
    register: (payload) => request('/auth/register', { method: 'POST', body: payload }),
    login: (payload) => request('/auth/login', { method: 'POST', body: payload }),

    // Services
    listServices: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/services${qs ? `?${qs}` : ''}`);
    },
    getService: (id) => request(`/services/${id}`),
    createService: (payload) => request('/services', { method: 'POST', body: payload, auth: true }),
    updateService: (id, payload) => request(`/services/${id}`, { method: 'PATCH', body: payload, auth: true }),
    deleteService: (id) => request(`/services/${id}`, { method: 'DELETE', auth: true }),

    // Bookings
    listBookings: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/bookings${qs ? `?${qs}` : ''}`);
    },
    getBooking: (id) => request(`/bookings/${id}`),
    createBooking: (payload) => request('/bookings', { method: 'POST', body: payload }),
    updateBookingStatus: (id, status) => request(`/bookings/${id}/status`, { method: 'PATCH', body: { status } }),
    cancelBooking: (id) => request(`/bookings/${id}/cancel`, { method: 'PATCH' }),
  };
})();

const Auth = {
  save(session) {
    window.localStorage.setItem('en2h_token', session.accessToken);
    window.localStorage.setItem('en2h_user', JSON.stringify(session.user));
  },
  user() {
    const raw = window.localStorage.getItem('en2h_user');
    return raw ? JSON.parse(raw) : null;
  },
  isLoggedIn() {
    return !!window.localStorage.getItem('en2h_token');
  },
  logout() {
    window.localStorage.removeItem('en2h_token');
    window.localStorage.removeItem('en2h_user');
    window.location.href = 'index.html';
  },
};
