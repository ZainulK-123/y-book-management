/**
 * Book Management System - Bundled Script
 * Includes all modules and logic for local execution without a server.
 */

// --- UTILS: Constants ---
const STORAGE_KEYS = {
    BOOKS: 'bookCollection',
    SETTINGS: 'appSettings',
    USERS: 'users',
    CURRENT_USER: 'currentUser'
};

const EVENTS = {
    BOOK_ADDED: 'bookAdded',
    BOOK_UPDATED: 'bookUpdated',
    BOOK_DELETED: 'bookDeleted',
    FILTER_CHANGED: 'filterChanged',
    SEARCH: 'search'
};

const GENRES = [
    'Fiction', 'Non-Fiction', 'Sci-Fi',
    'Mystery', 'Biography', 'Education',
    'Romance', 'History', 'Horror', 'Self-Help'
];

const STATUS = {
    READ: 'Read',
    UNREAD: 'Unread',
    READING: 'Reading'
};

// --- UTILS: Helpers ---
const generateId = () => {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

const escapeHtml = (unsafe) => {
    if (typeof unsafe !== 'string') return unsafe;
    return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
};

const formatDate = (dateString) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString();
};

const debounce = (func, wait) => {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
};

// --- UTILS: Validation ---
const validateBook = (book) => {
    const errors = {};

    if (!book.title || book.title.trim().length < 2) {
        errors.title = "Title must be at least 2 characters long.";
    }

    if (!book.author || book.author.trim().length < 2) {
        errors.author = "Author name must be at least 2 characters long.";
    }

    if (book.year && (isNaN(book.year) || book.year < 1000 || book.year > new Date().getFullYear() + 1)) {
        errors.year = "Please enter a valid year.";
    }

    if (book.rating && (book.rating < 0 || book.rating > 5)) {
        errors.rating = "Rating must be between 0 and 5.";
    }

    return {
        isValid: Object.keys(errors).length === 0,
        errors
    };
};

// --- MODULE: Storage ---
const Storage = {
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

// --- MODULE: Books ---
class BookManager {
    constructor() {
        this.books = Storage.getBooks();
    }

    addBook(bookData) {
        const newBook = {
            ...bookData,
            id: generateId(),
            addedDate: new Date().toISOString()
        };
        this.books.unshift(newBook);
        this.save();
        return newBook;
    }

    updateBook(id, updatedData) {
        const index = this.books.findIndex(b => b.id === id);
        if (index !== -1) {
            this.books[index] = { ...this.books[index], ...updatedData };
            this.save();
            return true;
        }
        return false;
    }

    deleteBook(id) {
        this.books = this.books.filter(b => b.id !== id);
        this.save();
    }

    getBook(id) {
        return this.books.find(b => b.id === id);
    }

    save() {
        Storage.saveBooks(this.books);
    }

    getBooks(filters = {}) {
        let result = [...this.books];

        // Search Text
        if (filters.search) {
            const term = filters.search.toLowerCase();
            result = result.filter(b =>
                b.title.toLowerCase().includes(term) ||
                b.author.toLowerCase().includes(term) ||
                (b.isbn && b.isbn.includes(term))
            );
        }

        // Filter by Genre
        if (filters.genre && filters.genre !== 'all') {
            result = result.filter(b => b.genre === filters.genre);
        }

        // Filter by Status
        if (filters.status && filters.status !== 'all') {
            result = result.filter(b => b.status.toLowerCase() === filters.status.toLowerCase());
        }

        // Sorting
        if (filters.sortBy) {
            result.sort((a, b) => {
                const valA = a[filters.sortBy];
                const valB = b[filters.sortBy];

                if (typeof valA === 'string') {
                    return valA.localeCompare(valB);
                }
                return valB - valA; // Descending for numbers (rating, year)
            });
        }

        return result;
    }

    getStats() {
        const total = this.books.length;
        const read = this.books.filter(b => b.status === 'Read').length;
        const progress = total === 0 ? 0 : Math.round((read / total) * 100);

        return { total, read, progress };
    }
}

// --- MODULE: Auth ---
class AuthManager {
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

    checkAuth() {
        const path = window.location.pathname;
        const page = path.split('/').pop();
        const isAuthPage = page === 'login.html' || page === 'signup.html';
        const isMainPage = page === 'index.html' || page === ''; // Empty string for folder root

        if (!this.currentUser && isMainPage) {
            window.location.href = 'login.html';
        } else if (this.currentUser && isAuthPage) {
            window.location.href = 'index.html';
        }
    }
}

// --- MAIN APP ---
class App {
    constructor() {
        this.auth = new AuthManager();
        this.auth.checkAuth();

        const path = window.location.pathname;
        if (path.endsWith('login.html')) {
            this.initLogin();
        } else if (path.endsWith('signup.html')) {
            this.initSignup();
        } else {
            // Assume Main Page or failure to detect page means main logic should try to run
            if (document.getElementById('book-grid')) {
                this.bookManager = new BookManager();
                this.state = {
                    search: '',
                    genre: 'all',
                    status: 'all',
                    sortBy: 'title'
                };
                this.initMain();
            }
        }
    }

    // --- Auth Pages ---

    initLogin() {
        const form = document.getElementById('login-form');
        if (form) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                const email = document.getElementById('email').value;
                const password = document.getElementById('password').value;
                const result = this.auth.login(email, password);

                if (result.success) {
                    window.location.href = 'index.html';
                } else {
                    alert(result.message);
                }
            });
        }
    }

    initSignup() {
        const form = document.getElementById('signup-form');
        if (form) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                const name = document.getElementById('name').value;
                const email = document.getElementById('email').value;
                const password = document.getElementById('password').value;

                if (password.length < 6) {
                    alert('Password must be at least 6 characters.');
                    return;
                }

                const result = this.auth.signup(name, email, password);

                if (result.success) {
                    window.location.href = 'index.html';
                } else {
                    alert(result.message);
                }
            });
        }
    }

    // --- Main App ---

    initMain() {
        this.cacheDOM();
        this.bindEvents();
        this.renderGenres();
        this.render();

        // Use user name if available
        const user = this.auth.currentUser;
        if (user && document.getElementById('user-greeting')) {
            document.getElementById('user-greeting').textContent = `Hi, ${user.name.split(' ')[0]}`;
        }
    }

    cacheDOM() {
        this.grid = document.getElementById('book-grid');
        this.modal = document.getElementById('modal-overlay');
        this.form = document.getElementById('book-form');
        this.searchInput = document.getElementById('search-input');
        this.genreList = document.getElementById('genre-filter-list');
        this.statusList = document.getElementById('status-filter-list');

        this.stats = {
            total: document.getElementById('stat-total'),
            read: document.getElementById('stat-read'),
            progress: document.getElementById('stat-progress')
        };
    }

    bindEvents() {
        // Modal
        const addBtn = document.getElementById('add-book-btn');
        if (addBtn) addBtn.addEventListener('click', () => this.openModal());

        const closeBtn = document.getElementById('close-modal-btn');
        if (closeBtn) closeBtn.addEventListener('click', () => this.closeModal());

        const cancelBtn = document.getElementById('cancel-btn');
        if (cancelBtn) cancelBtn.addEventListener('click', () => this.closeModal());

        if (this.modal) {
            this.modal.addEventListener('click', (e) => {
                if (e.target === this.modal) this.closeModal();
            });
        }

        // Form Submit
        if (this.form) this.form.addEventListener('submit', (e) => this.handleSave(e));

        // Search & Sort
        if (this.searchInput) {
            this.searchInput.addEventListener('input', (e) => {
                this.state.search = e.target.value;
                this.render();
            });
        }

        const sortSelect = document.getElementById('sort-select');
        if (sortSelect) {
            sortSelect.addEventListener('change', (e) => {
                this.state.sortBy = e.target.value;
                this.render();
            });
        }

        // Filters (Delegation)
        if (this.genreList) {
            this.genreList.addEventListener('click', (e) => {
                const item = e.target.closest('.filter-item');
                if (!item) return;

                this.genreList.querySelectorAll('.filter-item').forEach(i => i.classList.remove('active'));
                item.classList.add('active');

                this.state.genre = item.dataset.filter || item.innerText;
                if (this.state.genre === 'All Books') this.state.genre = 'all';

                this.render();
            });
        }

        if (this.statusList) {
            this.statusList.addEventListener('click', (e) => {
                const item = e.target.closest('.filter-item');
                if (!item) return;

                this.statusList.querySelectorAll('.filter-item').forEach(i => i.classList.remove('active'));
                item.classList.add('active');

                this.state.status = item.dataset.status;
                this.render();
            });
        }

        // Card Actions (Delete/Edit)
        if (this.grid) {
            this.grid.addEventListener('click', (e) => {
                const btn = e.target.closest('button');
                if (!btn) return;

                const id = btn.dataset.id;
                if (btn.classList.contains('delete')) {
                    if (confirm('Delete this book?')) {
                        this.bookManager.deleteBook(id);
                        this.render();
                    }
                } else if (btn.classList.contains('edit')) {
                    const book = this.bookManager.getBook(id);
                    this.openModal(book);
                }
            });
        }

        // Logout
        const logoutBtn = document.getElementById('logout-btn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => {
                this.auth.logout();
            });
        }
    }

    renderGenres() {
        if (!this.genreList) return;

        // Clear all except 'All'
        this.genreList.innerHTML = `
            <li class="filter-item active" data-filter="all">
                <span>All Books</span>
                <span class="count-badge" id="count-all">0</span>
            </li>
        `;

        GENRES.forEach(genre => {
            const li = document.createElement('li');
            li.className = 'filter-item';
            li.dataset.filter = genre;
            li.innerHTML = `<span>${genre}</span> <span class="count-badge" id="count-${genre}">0</span>`;
            this.genreList.appendChild(li);
        });
    }

    render() {
        if (!this.grid) return;

        const books = this.bookManager.getBooks(this.state);
        const stats = this.bookManager.getStats();

        // Update Stats UI
        if (this.stats.total) this.stats.total.textContent = stats.total;
        if (this.stats.read) this.stats.read.textContent = stats.read;
        if (this.stats.progress) this.stats.progress.textContent = `${stats.progress}%`;

        // Update Counts
        const allBooks = this.bookManager.getBooks({}); // get all
        const countAllEl = document.getElementById('count-all');
        if (countAllEl) countAllEl.textContent = allBooks.length;

        GENRES.forEach(g => {
            const count = allBooks.filter(b => b.genre === g).length;
            const el = document.getElementById(`count-${g}`);
            if (el) el.textContent = count;
        });

        // Render Grid
        this.grid.innerHTML = '';
        if (books.length === 0) {
            this.grid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 2rem; color: #666;">No books found matching criteria.</div>';
            return;
        }

        books.forEach(book => {
            const card = document.createElement('div');
            card.className = 'book-card';

            const stars = '★'.repeat(Math.floor(book.rating || 0)) + '☆'.repeat(5 - Math.floor(book.rating || 0));
            const statusClass = book.status ? `status-${book.status.toLowerCase()}` : '';

            card.innerHTML = `
                <div class="book-card-content">
                    <div class="book-cover-placeholder">
                        <i class="fa-solid fa-book"></i>
                    </div>
                    <div class="book-title" title="${book.title}">${book.title}</div>
                    <div class="book-author">by ${book.author}</div>
                    
                    <div class="book-details">
                        <span>${book.year || 'N/A'}</span>
                        <span class="book-rating" title="${book.rating}/5">${stars}</span>
                    </div>
                    
                    <div class="book-details">
                        <span class="status-badge ${statusClass}">${book.status || 'Unread'}</span>
                        <span>${book.genre}</span>
                    </div>
                </div>
                <div class="card-actions">
                    <button class="btn-icon edit" data-id="${book.id}" title="Edit"><i class="fa-solid fa-pen-to-square"></i></button>
                    <button class="btn-icon delete" data-id="${book.id}" title="Delete"><i class="fa-solid fa-trash"></i></button>
                </div>
            `;
            this.grid.appendChild(card);
        });
    }

    openModal(book = null) {
        if (!this.modal) return;
        this.modal.classList.add('active');
        if (book) {
            document.getElementById('modal-title').innerText = 'Edit Book';
            document.getElementById('book-id').value = book.id;
            document.getElementById('title').value = book.title;
            document.getElementById('author').value = book.author;
            document.getElementById('isbn').value = book.isbn || '';
            document.getElementById('genre').value = book.genre || 'Fiction';
            document.getElementById('year').value = book.year || '';
            document.getElementById('pages').value = book.pages || '';
            document.getElementById('status').value = book.status || 'Unread';
            document.getElementById('rating').value = book.rating || 0;
            document.getElementById('description').value = book.description || '';
        } else {
            document.getElementById('modal-title').innerText = 'Add New Book';
            this.form.reset();
            document.getElementById('book-id').value = '';
        }
    }

    closeModal() {
        if (this.modal) this.modal.classList.remove('active');
    }

    handleSave(e) {
        e.preventDefault();

        const data = {
            title: document.getElementById('title').value,
            author: document.getElementById('author').value,
            isbn: document.getElementById('isbn').value,
            genre: document.getElementById('genre').value,
            year: parseInt(document.getElementById('year').value) || null,
            pages: parseInt(document.getElementById('pages').value) || null,
            status: document.getElementById('status').value,
            rating: parseFloat(document.getElementById('rating').value) || 0,
            description: document.getElementById('description').value
        };

        const validation = validateBook(data);
        if (!validation.isValid) {
            alert(Object.values(validation.errors).join('\n'));
            return;
        }

        const id = document.getElementById('book-id').value;
        if (id) {
            this.bookManager.updateBook(id, data);
        } else {
            this.bookManager.addBook(data);
        }

        this.closeModal();
        this.render();
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    new App();
});
