// API Client para Nexus Backend
class NexusAPI {
    constructor() {
        this.baseURL = 'http://localhost:3001/api';
        this.token = localStorage.getItem('nexus_token');
        this.user = JSON.parse(localStorage.getItem('nexus_user') || 'null');
    }

    // Métodos de utilidad
    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        const config = {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        };

        if (this.token) {
            config.headers.Authorization = `Bearer ${this.token}`;
        }

        try {
            const response = await fetch(url, config);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Error en la petición');
            }

            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    async uploadFile(endpoint, file, additionalData = {}) {
        const formData = new FormData();
        formData.append('file', file);
        
        Object.keys(additionalData).forEach(key => {
            formData.append(key, additionalData[key]);
        });

        const config = {
            method: 'POST',
            headers: {},
            body: formData
        };

        if (this.token) {
            config.headers.Authorization = `Bearer ${this.token}`;
        }

        try {
            const response = await fetch(`${this.baseURL}${endpoint}`, config);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Error subiendo archivo');
            }

            return data;
        } catch (error) {
            console.error('Upload Error:', error);
            throw error;
        }
    }

    // Guardar token y usuario
    setAuth(token, user) {
        this.token = token;
        this.user = user;
        localStorage.setItem('nexus_token', token);
        localStorage.setItem('nexus_user', JSON.stringify(user));
    }

    // Limpiar auth
    clearAuth() {
        this.token = null;
        this.user = null;
        localStorage.removeItem('nexus_token');
        localStorage.removeItem('nexus_user');
    }

    // ==================== AUTENTICACIÓN ====================
    async register(name, email, password) {
        const data = await this.request('/auth/register', {
            method: 'POST',
            body: JSON.stringify({ name, email, password })
        });
        this.setAuth(data.data.token, data.data.user);
        return data;
    }

    async login(email, password) {
        const data = await this.request('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });
        this.setAuth(data.data.token, data.data.user);
        return data;
    }

    async getProfile() {
        const data = await this.request('/auth/me');
        this.user = data.data.user;
        localStorage.setItem('nexus_user', JSON.stringify(this.user));
        return data;
    }

    async updateProfile(profileData) {
        const data = await this.request('/auth/profile', {
            method: 'PUT',
            body: JSON.stringify(profileData)
        });
        this.user = data.data.user;
        localStorage.setItem('nexus_user', JSON.stringify(this.user));
        return data;
    }

    async logout() {
        try {
            await this.request('/auth/logout', { method: 'POST' });
        } catch (error) {
            console.error('Error en logout:', error);
        }
        this.clearAuth();
    }

    // ==================== VIDEOS ====================
    async uploadVideo(file, title, description = '', type = 'video', tags = '') {
        return await this.uploadFile('/videos/upload', file, {
            title,
            description,
            type,
            tags
        });
    }

    async getVideos(page = 1, limit = 10, type = 'video') {
        return await this.request(`/videos?page=${page}&limit=${limit}&type=${type}`);
    }

    async getVideo(id) {
        return await this.request(`/videos/${id}`);
    }

    async likeVideo(id) {
        return await this.request(`/videos/${id}/like`, { method: 'POST' });
    }

    async commentVideo(id, text) {
        return await this.request(`/videos/${id}/comment`, {
            method: 'POST',
            body: JSON.stringify({ text })
        });
    }

    async deleteVideo(id) {
        return await this.request(`/videos/${id}`, { method: 'DELETE' });
    }

    async getUserVideos(userId, page = 1, limit = 10) {
        return await this.request(`/videos/user/${userId}?page=${page}&limit=${limit}`);
    }

    // ==================== STORIES ====================
    async uploadStory(file) {
        return await this.uploadFile('/stories/upload', file);
    }

    async getStories() {
        return await this.request('/stories');
    }

    async viewStory(id) {
        return await this.request(`/stories/${id}/view`, { method: 'POST' });
    }

    async deleteStory(id) {
        return await this.request(`/stories/${id}`, { method: 'DELETE' });
    }

    // ==================== USUARIOS ====================
    async searchUsers(query, limit = 10) {
        return await this.request(`/users?q=${encodeURIComponent(query)}&limit=${limit}`);
    }

    async getUser(id) {
        return await this.request(`/users/${id}`);
    }

    async followUser(id) {
        return await this.request(`/users/${id}/follow`, { method: 'POST' });
    }

    async getUserFollowers(id, page = 1, limit = 20) {
        return await this.request(`/users/${id}/followers?page=${page}&limit=${limit}`);
    }

    async getUserFollowing(id, page = 1, limit = 20) {
        return await this.request(`/users/${id}/following?page=${page}&limit=${limit}`);
    }

    // ==================== CHAT ====================
    async getChats() {
        return await this.request('/chats');
    }

    async getChatMessages(userId, page = 1, limit = 50) {
        return await this.request(`/chats/${userId}?page=${page}&limit=${limit}`);
    }

    async sendMessage(userId, content, type = 'text', file = null) {
        if (file) {
            return await this.uploadFile(`/chats/${userId}/message`, file, {
                content,
                type
            });
        } else {
            return await this.request(`/chats/${userId}/message`, {
                method: 'POST',
                body: JSON.stringify({ content, type })
            });
        }
    }

    async markMessageAsRead(messageId) {
        return await this.request(`/chats/${messageId}/read`, {
            method: 'PUT'
        });
    }

    async deleteMessage(messageId) {
        return await this.request(`/chats/${messageId}`, { method: 'DELETE' });
    }

    // ==================== UTILIDADES ====================
    isAuthenticated() {
        return !!this.token && !!this.user;
    }

    getCurrentUser() {
        return this.user;
    }

    getAuthHeader() {
        return this.token ? `Bearer ${this.token}` : null;
    }
}

// Crear instancia global
const nexusAPI = new NexusAPI();

// Exportar para uso en otros scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = NexusAPI;
} else {
    window.NexusAPI = NexusAPI;
    window.nexusAPI = nexusAPI;
}
