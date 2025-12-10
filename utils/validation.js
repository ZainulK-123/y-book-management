export const validateBook = (book) => {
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
