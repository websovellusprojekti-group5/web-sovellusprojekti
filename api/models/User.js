import { pool } from './db.js'
import { ensureFavoriteListForUser } from './Favorite.js'
import crypto from 'node:crypto'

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
            [result.rows[0].id, 'Suosikit']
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
        `SELECT id, username, email, password_hash, created_at, token_version
        FROM users
        WHERE email = $1`,
        [email]
    )
    return result.rows[0]
}
export const findUserById = async (id) => {
    const result = await pool.query(
        `SELECT id, username, email, created_at, token_version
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
        r.user_id,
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
            lists.list_token,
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
export const deleteUser = async (userId) => {
    const client = await pool.connect()
    
    try {
        await client.query('BEGIN')

        const user = await client.query(
            `SELECT id FROM users WHERE id = $1 FOR UPDATE`,
            [userId]
        )
        if (user.rowCount === 0) {
            await client.query('ROLLBACK')
            return false
        }
        const groups = await client.query(
            `SELECT g.id
            FROM groups g
            JOIN group_members gm ON gm.group_id = g.id
            WHERE gm.user_id = $1
                AND gm.request_status = 'accepted'
            ORDER BY g.id
            FOR UPDATE of g`,
            [userId]
        )
        for (const group of groups.rows) {
            const members = await client.query(
                `SELECT user_id, role
                FROM group_members
                WHERE group_id = $1
                    AND request_status = 'accepted'
                ORDER BY joined_at ASC NULLS LAST, user_id ASC
                FOR UPDATE`,
                [group.id]
            )

            const departing = members.rows.find(
                member => member.user_id === userId
            )
            const remaining  = members.rows.filter(
                member => member.user_id !== userId
            )

            if (remaining.length === 0) {
                await client.query(
                    `DELETE FROM groups WHERE id = $1`,
                    [group.id]
                )
                continue
            }
            const hasOtherOwner = remaining.some(
                member => member.role === 'owner'
            )

            if (departing?.role === 'owner' && !hasOtherOwner) {
                const successor = remaining[0]
                
                await client.query(
                    `UPDATE group_members
                    SET role = 'owner'
                    WHERE group_id = $1 AND user_id = $2`,
                    [group.id, successor.user_id]
                )
            }
        }
        await client.query(
            `DELETE FROM users WHERE id = $1`,
            [userId]
        )
        await client.query('COMMIT')
            return true
    } catch (error) {
        await client.query('ROLLBACK')
        throw error        
    } finally {
        client.release()
    }
}

export const createListForUser = async (userId, name) => {
    const result = await pool.query(
        `INSERT INTO lists (user_id, name, is_public)
         VALUES ($1, $2, false)
         RETURNING id, name, is_public, list_token`,
        [userId, name]
    )

    return result.rows[0]
}

export const setUserListSharing = async (userId, listId, isPublic) => {
    if (!isPublic) {
        const result = await pool.query(
            `UPDATE lists
             SET is_public = false,
                 list_token = NULL
             WHERE id = $1 AND user_id = $2
             RETURNING id, name, is_public, list_token`,
            [listId, userId]
        )
        return result.rows[0] ?? null
    }

    const listToken = crypto.randomBytes(32).toString('base64url')
    const result = await pool.query(
        `UPDATE lists
         SET is_public = true,
             list_token = COALESCE(list_token, $3)
         WHERE id = $1 AND user_id = $2
         RETURNING id, name, is_public, list_token`,
        [listId, userId, listToken]
    )
    return result.rows[0] ?? null
}

export const findPublicListByToken = async (listToken) => {
    const result = await pool.query(
        `SELECT
            lists.id,
            lists.name,
            users.username,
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
         JOIN users ON users.id = lists.user_id
         LEFT JOIN list_movies ON list_movies.list_id = lists.id
         LEFT JOIN movies ON movies.id = list_movies.movie_id
         WHERE lists.list_token = $1
           AND lists.is_public = true
         GROUP BY lists.id, users.username`,
        [listToken]
    )
    return result.rows[0] ?? null
}

export const deleteListForUser = async (userId, listId) => {
    const result = await pool.query(
        `DELETE FROM lists
        WHERE id = $1 AND user_id = $2 AND name <> $3
        RETURNING id`,
        [listId, userId, 'Suosikit']
    )

    return result.rowCount > 0
}

export const updateUsername = async (userId,username) => {
    const result = await pool.query(
        `UPDATE users
        SET username = $1
        WHERE id = $2
        RETURNING id, username, email, created_at`,
        [username, userId]
    )
    return result.rows[0]
}

export const findPasswordHashByUserId = async (userId) => {
    const result = await pool.query(
        `SELECT password_hash
        FROM users
        WHERE id = $1`,
        [userId]
    )
    return result.rows[0]?.password_hash
}

export const updatePasswordHash = async (
    userId,
    currentHash,
    newHash
) => {
    const result = await pool.query(
        `UPDATE users
        SET password_hash = $1,
            token_version = token_version +1
        WHERE id = $2 AND password_hash = $3
        RETURNING id`,
        [newHash, userId, currentHash]
    )
    return result.rowCount > 0
}