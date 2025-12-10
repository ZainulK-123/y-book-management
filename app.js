import { BookManager } from './modules/books.js';
import { GENRES } from './utils/constants.js';
import { validateBook } from './utils/validation.js';

class App {
    constructor() {
        this.bookManager = new BookManager();
        this.state = {
            search: '',
            genre: 'all',
            status: 'all',
            sortBy: 'title'
        };

        // Check Auth (Simple check reusing existing localStorage logic)
        const user = localStorage.getItem('currentUser');
        if (!user && window.location.pathname.endsWith('index.html')) {
            window.location.href = 'login.html';
            return;
        }

        this.init();
    }

    init() {
        this.cacheDOM();
        this.bindEvents();
        this.renderGenres();
        this.render();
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
        document.getElementById('add-book-btn').addEventListener('click', () => this.openModal());
        document.getElementById('close-modal-btn').addEventListener('click', () => this.closeModal());
        document.getElementById('cancel-btn').addEventListener('click', () => this.closeModal());
        this.modal.addEventListener('click', (e) => {
            if (e.target === this.modal) this.closeModal();
        });

        // Form Submit
        this.form.addEventListener('submit', (e) => this.handleSave(e));

        // Search & Sort
        this.searchInput.addEventListener('input', (e) => {
            this.state.search = e.target.value;
            this.render();
        });

        document.getElementById('sort-select').addEventListener('change', (e) => {
            this.state.sortBy = e.target.value;
            this.render();
        });

        // Filters (Delegation)
        this.genreList.addEventListener('click', (e) => {
            const item = e.target.closest('.filter-item');
            if (!item) return;

            this.genreList.querySelectorAll('.filter-item').forEach(i => i.classList.remove('active'));
            item.classList.add('active');

            this.state.genre = item.dataset.filter || item.innerText;
            // Handle 'All' special case logic inside render or getter
            if (this.state.genre === 'All Books') this.state.genre = 'all';

            this.render();
        });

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

        // Logout
        document.getElementById('logout-btn').addEventListener('click', () => {
            localStorage.removeItem('currentUser');
            window.location.href = 'login.html';
        });
    }

    renderGenres() {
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
        const books = this.bookManager.getBooks(this.state);
        const stats = this.bookManager.getStats();

        // Update Stats UI
        this.stats.total.textContent = stats.total;
        this.stats.read.textContent = stats.read;
        this.stats.progress.textContent = `${stats.progress}%`;

        // Update Counts (Simplified for performance, optimal would be calculation in manager)
        const allBooks = this.bookManager.getBooks({}); // get all
        document.getElementById('count-all').textContent = allBooks.length;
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
        this.modal.classList.remove('active');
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
