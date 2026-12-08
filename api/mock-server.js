'use strict';

/**
 * Локальный mock server для проверки Postman-коллекции Reading Tracker API.
 * Не требует внешних зависимостей. Для production не предназначен.
 */

const http = require('node:http');
const { URL } = require('node:url');

const INITIAL_BOOKS = [
    {
        id: 1,
        title: '1984',
        author: 'Джордж Оруэлл',
        total_pages: 328,
        status: 'reading',
        current_page: 96,
        created_at: '2026-11-01T10:00:00.000Z'
    },
    {
        id: 2,
        title: 'Мастер и Маргарита',
        author: 'Михаил Булгаков',
        total_pages: 480,
        status: 'planned',
        current_page: 0,
        created_at: '2026-11-02T11:30:00.000Z'
    }
];

const STATUSES = new Set(['planned', 'reading', 'finished', 'dropped']);

function clone(value) {
    return JSON.parse(JSON.stringify(value));
}

function withProgress(book) {
    return {
        ...book,
        progress: Math.round((book.current_page / book.total_pages) * 100)
    };
}

function readJson(req) {
    return new Promise((resolve, reject) => {
        let raw = '';
        req.setEncoding('utf8');
        req.on('data', chunk => {
            raw += chunk;
            if (raw.length > 1_000_000) {
                reject(Object.assign(new Error('Request body is too large'), { code: 'BODY_TOO_LARGE' }));
                req.destroy();
            }
        });
        req.on('end', () => {
            if (!raw.trim()) return resolve({});
            try {
                resolve(JSON.parse(raw));
            } catch {
                reject(Object.assign(new Error('Invalid JSON body'), { code: 'INVALID_JSON' }));
            }
        });
        req.on('error', reject);
    });
}

function createMockServer() {
    let books = clone(INITIAL_BOOKS);
    const reviews = new Map();

    function send(res, status, payload) {
        const body = JSON.stringify(payload, null, 2);
        res.writeHead(status, {
            'Content-Type': 'application/json; charset=utf-8',
            'Content-Length': Buffer.byteLength(body),
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization',
            'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS'
        });
        res.end(body);
    }

    function notFound(res, message = 'Book not found', code = 'BOOK_NOT_FOUND') {
        send(res, 404, { error: message, code });
    }

    const server = http.createServer(async (req, res) => {
        if (req.method === 'OPTIONS') {
            res.writeHead(204, {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type, Authorization',
                'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS'
            });
            return res.end();
        }

        const url = new URL(req.url, 'http://localhost');
        const path = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : url.pathname;

        try {
            const body = ['POST', 'PUT', 'PATCH'].includes(req.method) ? await readJson(req) : {};

            // Authentication
            if (path === '/auth/login' && req.method === 'POST') {
                const username = url.searchParams.get('username') || body.username;
                if (username === 'reader' && body.password === 'read123') {
                    return send(res, 200, {
                        token: 'mock-reading-tracker-token',
                        user_id: 1,
                        username: 'reader',
                        message: 'Login successful'
                    });
                }
                return send(res, 401, {
                    error: 'Invalid credentials',
                    code: 'AUTH_ERROR'
                });
            }

            // Collection of books
            if (path === '/books' && req.method === 'GET') {
                const status = url.searchParams.get('status');
                const query = (url.searchParams.get('query') || '').trim().toLocaleLowerCase('ru');
                const sort = url.searchParams.get('sort') || 'title';

                let result = books.filter(book => {
                    const matchesStatus = !status || book.status === status;
                    const matchesQuery = !query ||
                        book.title.toLocaleLowerCase('ru').includes(query) ||
                        book.author.toLocaleLowerCase('ru').includes(query);
                    return matchesStatus && matchesQuery;
                });

                result = [...result].sort((a, b) => {
                    if (sort === 'author') return a.author.localeCompare(b.author, 'ru');
                    if (sort === 'progress') return withProgress(b).progress - withProgress(a).progress;
                    return a.title.localeCompare(b.title, 'ru');
                });

                return send(res, 200, { books: result.map(withProgress) });
            }

            if (path === '/books' && req.method === 'POST') {
                const title = String(body.title ?? url.searchParams.get('title') ?? '').trim();
                const author = String(body.author ?? '').trim();
                const totalPages = Number(body.total_pages);
                const details = {};

                if (!title) details.title = 'Title is required';
                if (!author) details.author = 'Author is required';
                if (!Number.isInteger(totalPages) || totalPages <= 0) {
                    details.total_pages = 'Total pages must be a positive integer';
                }
                if (Object.keys(details).length > 0) {
                    return send(res, 400, {
                        error: 'Validation failed',
                        code: 'VALIDATION_ERROR',
                        details
                    });
                }
                if (books.some(book => book.title.toLocaleLowerCase('ru') === title.toLocaleLowerCase('ru'))) {
                    return send(res, 409, {
                        error: 'Book with this title already exists',
                        code: 'BOOK_EXISTS',
                        details: { title: 'Title is used by another book' }
                    });
                }

                const book = {
                    id: Math.max(0, ...books.map(item => item.id)) + 1,
                    title,
                    author,
                    total_pages: totalPages,
                    status: 'planned',
                    current_page: 0,
                    created_at: new Date().toISOString()
                };
                books.push(book);
                return send(res, 201, {
                    book_id: book.id,
                    message: 'Book created successfully',
                    created_at: book.created_at
                });
            }

            const bookMatch = path.match(/^\/books\/(\d+)$/);
            if (bookMatch) {
                const id = Number(bookMatch[1]);
                const book = books.find(item => item.id === id);
                if (!book) return notFound(res);

                if (req.method === 'GET') {
                    return send(res, 200, withProgress(book));
                }

                if (req.method === 'PATCH') {
                    const details = {};
                    if (body.status !== undefined && !STATUSES.has(body.status)) {
                        details.status = 'Unknown reading status';
                    }
                    if (body.current_page !== undefined &&
                        (!Number.isInteger(body.current_page) || body.current_page < 0 || body.current_page > book.total_pages)) {
                        details.current_page = `Current page must be an integer from 0 to ${book.total_pages}`;
                    }
                    if (Object.keys(details).length > 0) {
                        return send(res, 400, {
                            error: 'Validation failed',
                            code: 'VALIDATION_ERROR',
                            details
                        });
                    }

                    if (body.status !== undefined) book.status = body.status;
                    if (body.current_page !== undefined) book.current_page = body.current_page;
                    if (body.status === 'finished' && body.current_page === undefined) {
                        book.current_page = book.total_pages;
                    }
                    return send(res, 200, {
                        message: 'Book updated',
                        book: withProgress(book)
                    });
                }

                if (req.method === 'DELETE') {
                    books = books.filter(item => item.id !== id);
                    reviews.delete(id);
                    return send(res, 200, { message: 'Book deleted' });
                }
            }

            const reviewMatch = path.match(/^\/books\/(\d+)\/review$/);
            if (reviewMatch) {
                const bookId = Number(reviewMatch[1]);
                const book = books.find(item => item.id === bookId);
                if (!book) return notFound(res);

                if (req.method === 'PUT') {
                    const reviewText = String(body.review_text ?? '').trim();
                    const rating = body.rating === null ? null : Number(body.rating);
                    const details = {};
                    if (!reviewText) details.review_text = 'Review text is required';
                    if (rating !== null && (!Number.isInteger(rating) || rating < 1 || rating > 5)) {
                        details.rating = 'Rating must be null or an integer from 1 to 5';
                    }
                    if (Object.keys(details).length > 0) {
                        return send(res, 400, {
                            error: 'Validation failed',
                            code: 'VALIDATION_ERROR',
                            details
                        });
                    }

                    const previous = reviews.get(bookId);
                    const now = new Date().toISOString();
                    const review = {
                        book_id: bookId,
                        review_text: reviewText,
                        rating,
                        created_at: previous ? previous.created_at : now,
                        updated_at: now
                    };
                    reviews.set(bookId, review);
                    return send(res, 200, { message: 'Review saved', review });
                }

                if (req.method === 'GET') {
                    const review = reviews.get(bookId);
                    if (!review) return notFound(res, 'Review not found', 'REVIEW_NOT_FOUND');
                    return send(res, 200, review);
                }

                if (req.method === 'DELETE') {
                    if (!reviews.has(bookId)) return notFound(res, 'Review not found', 'REVIEW_NOT_FOUND');
                    reviews.delete(bookId);
                    return send(res, 200, { message: 'Review deleted' });
                }
            }

            return send(res, 404, { error: 'Endpoint not found', code: 'NOT_FOUND' });
        } catch (error) {
            if (error.code === 'INVALID_JSON') {
                return send(res, 400, { error: error.message, code: 'INVALID_JSON' });
            }
            if (error.code === 'BODY_TOO_LARGE') {
                return send(res, 413, { error: error.message, code: 'BODY_TOO_LARGE' });
            }
            console.error(error);
            return send(res, 500, { error: 'Internal mock server error', code: 'INTERNAL_ERROR' });
        }
    });

    return server;
}

if (require.main === module) {
    const port = Number(process.env.PORT || 3000);
    const server = createMockServer();
    server.listen(port, '0.0.0.0', () => {
        console.log(`Reading Tracker mock API: http://localhost:${port}`);
        console.log('Press Ctrl+C to stop.');
    });
}

module.exports = { createMockServer, INITIAL_BOOKS };
