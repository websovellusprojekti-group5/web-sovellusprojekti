import { pool } from './db.js'
import { ensureFavoriteListForUser, favoriteListName } from './Favorite.js'

export const createUser = async (username, email, passwordHash) => {
    const client = await pool.connect()

    try {
        await client.query('BEGIN')
        const result = await client.query(
            `INSERT INTO users (username, email, password_hash)
            VALUES ($1, $2, $3)
            RETURNING id, username, email, created_at`,
            [username, email, passwordHash]
        )
        await client.query(
            `INSERT INTO lists (user_id, name, is_public)
            VALUES ($1, $2, true)`,
            [result.rows[0].id, favoriteListName]
        )
        await client.query('COMMIT')

        return result.rows[0]
    } catch (error) {
        await client.query('ROLLBACK')
        throw error
    } finally {
        client.release()
    }
}
export const findUserByEmail = async (email) => {
    const result = await pool.query(
        `SELECT id, username, email, password_hash
        FROM users
        WHERE email = $1`,
        [email]
    )
    return result.rows[0]
}
export const findUserById = async (id) => {
    const result = await pool.query(
        `SELECT id, username, email 
        FROM users 
        WHERE id = $1`,
        [id]
    )
    return result.rows[0]
}
export const findProfileById = async (id) => {
    const result = await pool.query(
        `SELECT id, username
        FROM users
        WHERE id = $1`,
        [id]
    )
    return result.rows[0]
}
export const findReviewsByUserId = async (userId) => {
    const result = await pool.query(
        `SELECT
        r.id,
        r.rating,
        r.comment,
        r.created_at,
        m.id AS movie_id,
        m.tmdb_id,
        m.title,
        m.poster_path
        FROM reviews AS r
        JOIN movies AS m ON m.id = r.movie_id
        WHERE r.user_id = $1
        ORDER BY r.created_at DESC, r.id DESC`,
        [userId]
    )
    return result.rows
}
export const findListsByUserId = async(userId) => {
    await ensureFavoriteListForUser(userId)
    const result = await pool.query(
        `SELECT
            lists.id,
            lists.name,
            lists.is_public,
            COALESCE(
                json_agg(
                    json_build_object(
                        'tmdb_id', movies.tmdb_id,
                        'title', movies.title,
                        'poster_path', movies.poster_path,
                        'release_date', movies.release_date
                    ) ORDER BY movies.title
                ) FILTER (WHERE movies.id IS NOT NULL),
                '[]'::json
            ) AS movies
        FROM lists
        LEFT JOIN list_movies ON list_movies.list_id = lists.id
        LEFT JOIN movies ON movies.id = list_movies.movie_id
        WHERE lists.user_id = $1
        GROUP BY lists.id
        ORDER BY lists.id DESC`,
        [userId]
    )
    return result.rows
}

export const createListForUser = async (userId, name) => {
    const result = await pool.query(
        `INSERT INTO lists (user_id, name)
         VALUES ($1, $2)
         RETURNING id, name, is_public`,
        [userId, name]
    )

    return result.rows[0]
}

export const deleteListForUser = async (userId, listId) => {
    const result = await pool.query(
        `DELETE FROM lists
         WHERE id = $1
           AND user_id = $2
           AND name <> $3
         RETURNING id`,
        [listId, userId, favoriteListName]
    )

    return result.rowCount > 0
}