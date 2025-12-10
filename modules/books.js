import { Storage } from './storage.js';
import { generateId, formatDate } from '../utils/helpers.js';
import { EVENTS } from '../utils/constants.js';

export class BookManager {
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

    /* 
     * Update existing book
     */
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

    /*
     * Search and Filter logic
     */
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
