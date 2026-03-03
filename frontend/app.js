// Core Application Logic for Travel Saathi
const API_URL = '/api'; // Using relative path for unified server

// State Management
const state = {
    user: JSON.parse(localStorage.getItem('user')) || null,
    token: localStorage.getItem('token') || null,
    currentView: 'dashboard-view',
    currentChatUser: null,
    chatInterval: null
};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    initApp();
});

function initApp() {
    setupEventListeners();

    if (state.token) {
        showView('dashboard-view');
        updateUIForAuthenticatedUser();
    } else {
        showView('auth-view');
    }
}

// UI Updating
function updateUIForAuthenticatedUser() {
    const logoutBtn = document.getElementById('logout-btn');
    const bottomNav = document.getElementById('bottom-nav');

    if (state.token) {
        logoutBtn.style.display = 'block';
        bottomNav.style.display = 'flex';
    } else {
        logoutBtn.style.display = 'none';
        bottomNav.style.display = 'none';
    }
}

// Router
function showView(viewId) {
    const views = document.querySelectorAll('.view');
    views.forEach(view => {
        view.style.display = 'none';
    });

    const targetView = document.getElementById(viewId);
    if (targetView) {
        targetView.style.display = viewId === 'chat-window-view' ? 'flex' : 'block';
        state.currentView = viewId;

        // Hide bottom nav in chat window for immersion
        const bottomNav = document.getElementById('bottom-nav');
        if (bottomNav) {
            bottomNav.style.display = viewId === 'chat-window-view' ? 'none' : 'flex';
        }

        // View-specific initialization
        if (viewId === 'profile-view') {
            fetchProfile();
        } else if (viewId === 'explore-view') {
            fetchExplore();
        } else if (viewId === 'notifications-view') {
            fetchNotifications();
        } else if (viewId === 'chat-view') {
            fetchChats();
            stopChatPolling();
        }

        // Update nav active state
        const navItems = document.querySelectorAll('.nav-item');
        navItems.forEach(item => {
            if (item.getAttribute('data-view') === viewId) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        });
    }
}

// Event Listeners
function setupEventListeners() {
    // Auth Navigation
    const goToSignup = document.getElementById('go-to-signup');
    const goToLogin = document.getElementById('go-to-login');
    const loginContainer = document.getElementById('login-form-container');
    const signupContainer = document.getElementById('signup-form-container');

    if (goToSignup) {
        goToSignup.addEventListener('click', (e) => {
            e.preventDefault();
            loginContainer.style.display = 'none';
            signupContainer.style.display = 'block';
        });
    }

    if (goToLogin) {
        goToLogin.addEventListener('click', (e) => {
            e.preventDefault();
            signupContainer.style.display = 'none';
            loginContainer.style.display = 'block';
        });
    }

    // Forms
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }

    const signupForm = document.getElementById('signup-form');
    if (signupForm) {
        signupForm.addEventListener('submit', handleSignup);
    }

    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }

    // Navigation
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const viewId = item.getAttribute('data-view');
            if (viewId) showView(viewId);
        });
    });

    // Search
    const searchBtn = document.getElementById('search-btn');
    if (searchBtn) {
        searchBtn.addEventListener('click', performSearch);
    }

    // Post Trip
    const postTripForm = document.getElementById('post-trip-form');
    if (postTripForm) {
        postTripForm.addEventListener('submit', handlePostTrip);
    }

    // Profile Edit
    const editProfileBtn = document.getElementById('edit-profile-btn');
    if (editProfileBtn) {
        editProfileBtn.addEventListener('click', openEditProfileModal);
    }

    const editProfileForm = document.getElementById('edit-profile-form');
    if (editProfileForm) {
        editProfileForm.addEventListener('submit', handleUpdateProfile);
    }

    const closeEditModal = document.getElementById('close-edit-modal-btn');
    if (closeEditModal) {
        closeEditModal.addEventListener('click', () => {
            document.getElementById('edit-profile-modal').style.display = 'none';
        });
    }

    // Notifications Bell
    const bell = document.getElementById('notification-bell');
    if (bell) {
        bell.addEventListener('click', () => showView('notifications-view'));
    }

    // Modal
    const closeModal = document.getElementById('close-modal-btn');
    if (closeModal) {
        closeModal.addEventListener('click', () => {
            document.getElementById('profile-modal').style.display = 'none';
        });
    }

    const modalOverlay = document.querySelector('.modal-overlay');
    if (modalOverlay) {
        modalOverlay.addEventListener('click', () => {
            document.getElementById('profile-modal').style.display = 'none';
        });
    }

    // Chat
    const chatBackBtn = document.getElementById('chat-back-btn');
    if (chatBackBtn) {
        chatBackBtn.addEventListener('click', () => showView('chat-view'));
    }

    const sendMessageBtn = document.getElementById('send-message-btn');
    if (sendMessageBtn) {
        sendMessageBtn.addEventListener('click', handleSendMessage);
    }

    const messageInput = document.getElementById('message-input');
    if (messageInput) {
        messageInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') handleSendMessage();
        });
    }
}

// API Helpers
async function apiPost(endpoint, data, authenticated = false, method = 'POST') {
    const headers = { 'Content-Type': 'application/json' };
    if (authenticated && state.token) {
        headers['Authorization'] = `Bearer ${state.token}`;
    }

    try {
        const response = await fetch(`${API_URL}${endpoint}`, {
            method: method,
            headers: headers,
            body: JSON.stringify(data)
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || 'Something went wrong');
        return result;
    } catch (error) {
        showNotification(error.message, 'error');
        throw error;
    }
}

async function apiGet(endpoint, authenticated = true) {
    const headers = {};
    if (authenticated && state.token) {
        headers['Authorization'] = `Bearer ${state.token}`;
    }

    try {
        const response = await fetch(`${API_URL}${endpoint}`, { headers });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || 'Something went wrong');
        return result;
    } catch (error) {
        showNotification(error.message, 'error');
        throw error;
    }
}

// Handlers
async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    try {
        const data = await apiPost('/auth/login', { email, password });
        state.token = data.access_token;
        state.user = data.user;
        localStorage.setItem('token', state.token);
        localStorage.setItem('user', JSON.stringify(state.user));

        showNotification(`Welcome back, ${state.user.name}!`);
        showView('dashboard-view');
        updateUIForAuthenticatedUser();
    } catch (error) {
        // Error already handled by apiPost
    }
}

async function handleSignup(e) {
    e.preventDefault();
    const name = document.getElementById('signup-name').value;
    const email = document.getElementById('signup-email').value;
    const phone = document.getElementById('signup-phone').value;
    const password = document.getElementById('signup-password').value;
    const age = document.getElementById('signup-age').value;
    const gender = document.getElementById('signup-gender').value;

    try {
        await apiPost('/auth/register', { name, email, phone, password, age: parseInt(age), gender });
        showNotification('Registration successful! Please login.');
        document.getElementById('go-to-login').click();
    } catch (error) {
        // Error already handled
    }
}

function handleLogout() {
    state.user = null;
    state.token = null;
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    showNotification('Logged out successfully');
    showView('auth-view');
    updateUIForAuthenticatedUser();
}

async function performSearch() {
    const from = document.getElementById('search-from').value;
    const to = document.getElementById('search-to').value;

    const container = document.getElementById('companions-list');
    container.innerHTML = '<div style="text-align: center; padding: 40px;">Searching...</div>';

    try {
        const results = await apiGet(`/trips/discover?from_location=${from}&to_location=${to}`);
        renderTrips(results);
    } catch (error) {
        container.innerHTML = '<div style="text-align: center; padding: 40px; color: var(--primary);">Failed to fetch companions.</div>';
    }
}

async function handlePostTrip(e) {
    e.preventDefault();
    const tripData = {
        from_location: document.getElementById('post-from').value,
        to_location: document.getElementById('post-to').value,
        date_time: document.getElementById('post-datetime').value,
        mode: document.getElementById('post-mode').value,
        group_size: 1,
        preferences: {}
    };

    try {
        await apiPost('/trips/create', tripData, true);
        showNotification('Trip posted successfully!');
        showView('dashboard-view');
        // Refresh search if on same criteria or just show new one
        performSearch();
    } catch (error) {
        // Error handled
    }
}

async function fetchNotifications() {
    const container = document.getElementById('notifications-list');
    container.innerHTML = '<div style="text-align: center; padding: 40px;">Checking messages...</div>';
    try {
        const requests = await apiGet('/trips/requests');
        renderNotifications(requests);
    } catch (error) {
        container.innerHTML = '<div style="text-align: center; padding: 40px; color: var(--primary);">Failed to fetch notifications.</div>';
    }
}

function renderNotifications(requests) {
    const container = document.getElementById('notifications-list');
    if (requests.length === 0) {
        container.innerHTML = '<div style="text-align: center; padding: 40px; color: var(--text-muted);">No new travel requests.</div>';
        return;
    }

    container.innerHTML = '';
    requests.forEach(req => {
        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `
            <div style="display: flex; gap: 12px; align-items: center;">
                <div style="width: 40px; height: 40px; border-radius: 50%; background: #eee; display: flex; align-items: center; justify-content: center; font-weight: bold;">
                    ${req.requester.name.charAt(0)}
                </div>
                <div style="flex: 1;">
                    <p style="font-size: 0.9rem;"><strong>${req.requester.name}</strong> wants to join your trip to <strong>${req.destination}</strong></p>
                    <p style="font-size: 0.75rem; color: var(--text-muted);">${new Date(req.timestamp).toLocaleString()}</p>
                </div>
            </div>
            <div style="margin-top: 12px; display: flex; gap: 8px;">
                <button class="btn btn-primary" style="flex: 1; padding: 8px;" onclick="handleRequestAction('${req.request_id}', 'accepted')">Accept</button>
                <button class="btn btn-outline" style="flex: 1; padding: 8px;" onclick="handleRequestAction('${req.request_id}', 'rejected')">Decline</button>
                <button class="btn-text" style="font-size: 0.8rem;" onclick="viewRequesterProfile('${req.requester.id}')">View Profile</button>
            </div>
        `;
        container.appendChild(card);
    });
}

window.handleRequestAction = async function (requestId, action) {
    try {
        await apiPost('/trips/handle-request', { request_id: parseInt(requestId), action }, true);
        showNotification(`Request ${action}!`);
        fetchNotifications();

        if (action === 'accepted') {
            showView('chat-view');
        }
    } catch (error) {
        // Handled
    }
};

window.viewRequesterProfile = async function (userId) {
    try {
        const profile = await apiGet(`/auth/profile/${userId}`);
        const modal = document.getElementById('profile-modal');
        const content = document.getElementById('modal-profile-content');

        content.innerHTML = `
            <div style="text-align: center; margin-bottom: 20px;">
                <div style="width: 80px; height: 80px; border-radius: 50%; background: var(--primary); margin: 0 auto 12px; display: flex; align-items: center; justify-content: center; font-size: 2rem; color: white; font-weight: bold;">
                    ${profile.name.charAt(0)}
                </div>
                <h2 style="margin: 0;">${profile.name}</h2>
                <div style="display: flex; justify-content: center; gap: 8px; margin-top: 8px;">
                     <span class="badge" style="background: #E8F5E9; color: #2E7D32;">Trust: ${profile.trust_score}</span>
                     ${profile.verified ? '<span class="badge" style="background: #E3F2FD; color: #1565C0;">Verified</span>' : ''}
                </div>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 20px; border-top: 1px solid var(--border); padding-top: 20px;">
                <div>
                    <label style="font-size: 0.8rem; color: var(--text-muted); display: block;">Gender</label>
                    <span style="font-weight: 700;">${profile.gender || 'Not set'}</span>
                </div>
                <div>
                    <label style="font-size: 0.8rem; color: var(--text-muted); display: block;">Age</label>
                    <span style="font-weight: 700;">${profile.age || 'Not set'}</span>
                </div>
            </div>
            <div style="margin-top: 20px;">
                <label style="font-size: 0.8rem; color: var(--text-muted); display: block;">Bio</label>
                <p style="margin: 4px 0 0;">${profile.bio || 'No bio provided.'}</p>
            </div>
            <div style="margin-top: 20px;">
                <label style="font-size: 0.8rem; color: var(--text-muted); display: block;">Personality</label>
                <p style="margin: 4px 0 0;">${profile.travel_personality || 'Not specified'}</p>
            </div>
        `;

        modal.style.display = 'block';
    } catch (error) {
        // Handled
    }
};

async function fetchProfile() {
    const container = document.getElementById('profile-content');
    try {
        const profile = await apiGet('/auth/profile');
        state.userProfile = profile; // Cache for editing
        renderProfile(profile);
    } catch (error) {
        container.innerHTML = '<div style="text-align: center; padding: 40px; color: var(--primary);">Failed to load profile.</div>';
    }
}

function openEditProfileModal() {
    const profile = state.userProfile;
    if (!profile) return;

    document.getElementById('edit-name').value = profile.name || '';
    document.getElementById('edit-phone').value = profile.phone || '';
    document.getElementById('edit-address').value = profile.address || '';
    document.getElementById('edit-age').value = profile.age || '';
    document.getElementById('edit-gender').value = profile.gender || 'Male';
    document.getElementById('edit-bio').value = profile.bio || '';

    document.getElementById('edit-profile-modal').style.display = 'block';
}

async function handleUpdateProfile(e) {
    e.preventDefault();
    const data = {
        name: document.getElementById('edit-name').value,
        phone: document.getElementById('edit-phone').value,
        address: document.getElementById('edit-address').value,
        age: parseInt(document.getElementById('edit-age').value),
        gender: document.getElementById('edit-gender').value,
        bio: document.getElementById('edit-bio').value
    };

    try {
        await apiPost('/auth/profile', data, true, 'PUT');
        showNotification('Profile updated successfully!');
        document.getElementById('edit-profile-modal').style.display = 'none';
        fetchProfile(); // Refresh
    } catch (error) {
        // Handled
    }
}

async function fetchExplore() {
    const container = document.getElementById('all-trips-list');
    if (!container) return;
    container.innerHTML = '<div style="text-align: center; padding: 40px;">Exploring trips...</div>';
    try {
        const results = await apiGet('/trips/discover?from_location=&to_location=');
        renderTrips(results, 'all-trips-list');
    } catch (error) {
        container.innerHTML = '<div style="text-align: center; padding: 40px; color: var(--primary);">Failed to fetch trips.</div>';
    }
}

async function fetchChats() {
    const container = document.getElementById('chats-list');
    container.innerHTML = '<div style="text-align: center; padding: 40px;">Loading chats...</div>';
    try {
        const chats = await apiGet('/chat/active');
        renderChatList(chats);
    } catch (error) {
        container.innerHTML = '<div style="text-align: center; padding: 40px; color: var(--primary);">Failed to load chats.</div>';
    }
}

function renderChatList(chats) {
    const container = document.getElementById('chats-list');
    if (chats.length === 0) {
        container.innerHTML = '<div style="text-align: center; padding: 40px; color: var(--text-muted);">No active chats yet. Connect with travelers to start chatting!</div>';
        return;
    }

    container.innerHTML = '';
    chats.forEach(chat => {
        const item = document.createElement('div');
        item.className = 'card';
        item.style.cursor = 'pointer';
        item.style.display = 'flex';
        item.style.gap = '15px';
        item.style.alignItems = 'center';
        item.onclick = () => openChat(chat.id, chat.name);

        item.innerHTML = `
            <div style="width: 50px; height: 50px; border-radius: 50%; background: var(--primary); display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 1.2rem;">
                ${chat.name.charAt(0)}
            </div>
            <div style="flex: 1;">
                <h4 style="margin: 0;">${chat.name}</h4>
                <p style="font-size: 0.85rem; color: var(--text-muted); margin: 4px 0 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                    ${chat.last_message}
                </p>
            </div>
            ${chat.timestamp ? `<span style="font-size: 0.7rem; color: var(--text-muted);">${new Date(chat.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>` : ''}
        `;
        container.appendChild(item);
    });
}

function openChat(userId, userName) {
    state.currentChatUser = { id: userId, name: userName };
    document.getElementById('chat-user-name').innerText = userName;
    document.getElementById('message-list').innerHTML = '<div style="text-align: center; padding: 20px;">Loading messages...</div>';

    showView('chat-window-view');
    fetchMessages();

    // Start polling
    state.chatInterval = setInterval(fetchMessages, 3000);
}

function stopChatPolling() {
    if (state.chatInterval) {
        clearInterval(state.chatInterval);
        state.chatInterval = null;
    }
}

async function fetchMessages() {
    if (!state.currentChatUser) return;

    try {
        const messages = await apiGet(`/chat/history/${state.currentChatUser.id}`);
        renderMessages(messages);
    } catch (error) {
        console.error("Failed to fetch messages", error);
    }
}

function renderMessages(messages) {
    const list = document.getElementById('message-list');
    const isAtBottom = list.scrollHeight - list.scrollTop <= list.clientHeight + 100;

    list.innerHTML = '';
    messages.forEach(msg => {
        const isMe = msg.sender_id == state.user.id;
        const msgEl = document.createElement('div');
        msgEl.style.maxWidth = '80%';
        msgEl.style.padding = '10px 15px';
        msgEl.style.borderRadius = '18px';
        msgEl.style.fontSize = '0.9rem';
        msgEl.style.alignSelf = isMe ? 'flex-end' : 'flex-start';
        msgEl.style.background = isMe ? 'var(--primary)' : 'white';
        msgEl.style.color = isMe ? 'white' : 'var(--text-main)';
        msgEl.style.boxShadow = '0 2px 5px rgba(0,0,0,0.05)';

        if (isMe) msgEl.style.borderBottomRightRadius = '4px';
        else msgEl.style.borderBottomLeftRadius = '4px';

        msgEl.innerHTML = `
            <div>${msg.message}</div>
            <div style="font-size: 0.65rem; text-align: right; margin-top: 4px; opacity: 0.8;">
                ${new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </div>
        `;
        list.appendChild(msgEl);
    });

    if (isAtBottom) {
        list.scrollTop = list.scrollHeight;
    }
}

async function handleSendMessage() {
    const input = document.getElementById('message-input');
    const message = input.value.trim();
    if (!message || !state.currentChatUser) return;

    input.value = '';
    try {
        await apiPost('/chat/send', { receiver_id: state.currentChatUser.id, message }, true);
        fetchMessages(); // Refresh immediately
    } catch (error) {
        // Handled
    }
}

function renderProfile(profile) {
    const container = document.getElementById('profile-content');
    if (!container) return;
    container.innerHTML = `
        <div style="text-align: center; margin-bottom: 20px;">
            <div style="width: 80px; height: 80px; border-radius: 50%; background: var(--primary); margin: 0 auto 12px; display: flex; align-items: center; justify-content: center; font-size: 2rem; color: white; font-weight: bold;">
                ${profile.name ? profile.name.charAt(0) : 'U'}
            </div>
            <h2 style="margin: 0;">${profile.name}</h2>
            <p style="color: var(--text-muted);">${profile.email}</p>
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 20px; border-top: 1px solid var(--border); padding-top: 20px;">
            <div>
                <label style="font-size: 0.8rem; color: var(--text-muted); display: block;">Trust Score</label>
                <span style="font-weight: 700; color: var(--secondary);">${profile.trust_score}</span>
            </div>
            <div>
                <label style="font-size: 0.8rem; color: var(--text-muted); display: block;">Status</label>
                <span style="font-weight: 700;">${profile.verified ? 'Verified' : 'Unverified'}</span>
            </div>
             <div>
                <label style="font-size: 0.8rem; color: var(--text-muted); display: block;">Phone</label>
                <span style="font-weight: 700;">${profile.phone || 'Not set'}</span>
            </div>
            <div>
                <label style="font-size: 0.8rem; color: var(--text-muted); display: block;">Address</label>
                <span style="font-weight: 700;">${profile.address || 'Not set'}</span>
            </div>
            <div>
                <label style="font-size: 0.8rem; color: var(--text-muted); display: block;">Gender</label>
                <span style="font-weight: 700;">${profile.gender || 'Not set'}</span>
            </div>
            <div>
                <label style="font-size: 0.8rem; color: var(--text-muted); display: block;">Age</label>
                <span style="font-weight: 700;">${profile.age || 'Not set'}</span>
            </div>
        </div>
        <div style="margin-top: 20px;">
            <label style="font-size: 0.8rem; color: var(--text-muted); display: block;">Bio</label>
            <p style="margin: 4px 0 0;">${profile.bio || 'No bio yet...'}</p>
        </div>
    `;
}

// Rendering Logic
function renderTrips(trips, containerId = 'companions-list') {
    const container = document.getElementById(containerId);
    if (trips.length === 0) {
        container.innerHTML = '<div style="text-align: center; padding: 40px; color: var(--text-muted);">No companions found for this route.</div>';
        return;
    }

    container.innerHTML = '';
    trips.forEach(trip => {
        const tripCard = document.createElement('div');
        tripCard.className = 'card traveler-card';
        tripCard.innerHTML = `
            <div style="display: flex; gap: 12px; align-items: center;">
                <div style="width: 50px; height: 50px; border-radius: 50%; background: #ddd; display: flex; align-items: center; justify-content: center; font-weight: bold; color: white;">
                    ${trip.user.name.charAt(0)}
                </div>
                <div style="flex: 1;">
                    <div style="display: flex; justify-content: space-between;">
                        <h4 style="font-weight: 700;">${trip.user.name}</h4>
                        <span style="color: var(--secondary); font-size: 0.8rem; font-weight: 700;">
                            ${trip.user.verified ? '<i class="fa-solid fa-check-circle"></i> Verified' : ''}
                        </span>
                    </div>
                    <p style="font-size: 0.9rem; color: var(--primary); font-weight: 600; margin: 4px 0;">${trip.from_location} <i class="fa-solid fa-arrow-right" style="font-size: 0.7rem;"></i> ${trip.to_location}</p>
                    <p style="font-size: 0.8rem; color: var(--text-muted);">${fromISO(trip.date_time)} • Mode: ${trip.mode}</p>
                </div>
            </div>
            <div style="margin-top: 12px; display: flex; justify-content: space-between; align-items: center;">
                <div style="display: flex; gap: 4px;">
                    <span class="badge" style="background: #E8F5E9; color: #2E7D32;">${trip.user.personality || 'Friendly'}</span>
                    <span class="badge" style="background: #E3F2FD; color: #1565C0;">Trust: ${trip.user.trust_score}</span>
                </div>
                <button class="btn-outline btn" style="padding: 8px 16px; font-size: 0.8rem;" onclick="requestJoin('${trip.trip_id}')">Request</button>
            </div>
        `;
        container.appendChild(tripCard);
    });
}

// Helpers
function fromISO(isoString) {
    const date = new Date(isoString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function showNotification(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerText = message;
    document.body.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

window.requestJoin = async function (tripId) {
    try {
        await apiPost('/trips/request-match', { trip_id: parseInt(tripId) }, true);
        showNotification('Join request sent!');
    } catch (error) {
        // Error handled
    }
};
