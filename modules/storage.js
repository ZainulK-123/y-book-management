import { STORAGE_KEYS } from '../utils/constants.js';

export const Storage = {
    get(key) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null;
        } catch (e) {
            console.error('Error reading from storage', e);
            return null;
        }
    },

    set(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (e) {
            console.error('Error writing to storage', e);
            return false;
        }
    },

    remove(key) {
        localStorage.removeItem(key);
    },

    getBooks() {
        return this.get(STORAGE_KEYS.BOOKS) || [];
    },

    saveBooks(books) {
        return this.set(STORAGE_KEYS.BOOKS, books);
    },

    getSettings() {
        return this.get(STORAGE_KEYS.SETTINGS) || { theme: 'light', sortBy: 'title' };
    }
};
