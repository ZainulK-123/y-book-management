import { Storage } from './storage.js';
import { generateId } from '../utils/helpers.js';
import { STORAGE_KEYS } from '../utils/constants.js';

export class AuthManager {
    constructor() {
        this.users = Storage.get(STORAGE_KEYS.USERS) || [];
        this.currentUser = Storage.get(STORAGE_KEYS.CURRENT_USER);
    }

    login(email, password) {
        const user = this.users.find(u => u.email === email && u.password === password);
        if (user) {
            Storage.set(STORAGE_KEYS.CURRENT_USER, user);
            return { success: true };
        }
        return { success: false, message: 'Invalid email or password.' };
    }

    signup(name, email, password) {
        if (this.users.find(u => u.email === email)) {
            return { success: false, message: 'Email already registered.' };
        }

        const newUser = {
            id: generateId(),
            name,
            email,
            password
        };

        this.users.push(newUser);
        Storage.set(STORAGE_KEYS.USERS, this.users);
        Storage.set(STORAGE_KEYS.CURRENT_USER, newUser); // Auto login
        return { success: true };
    }

    logout() {
        Storage.remove(STORAGE_KEYS.CURRENT_USER);
        window.location.href = 'login.html';
    }

    /*
     * Route Guards
     */
    checkAuth() {
        const path = window.location.pathname;
        const page = path.split('/').pop();
        const isAuthPage = page === 'login.html' || page === 'signup.html';
        const isMainPage = page === 'index.html' || page === '';

        if (!this.currentUser && isMainPage) {
            window.location.href = 'login.html';
        } else if (this.currentUser && isAuthPage) {
            window.location.href = 'index.html';
        }
    }
}
