import { pool } from './db.js'

export const getGroupThreads = async (groupId) => {
    const result = await pool.query(
        `SELECT
             gt.id,
             gt.group_id,
             gt.created_at,
             m.tmdb_id,
             m.title,
             m.release_date,
             m.poster_path
         FROM group_threads gt
         JOIN movies m ON m.id = gt.movie_id
         WHERE gt.group_id = $1
         ORDER BY gt.created_at DESC, gt.id DESC`,
        [groupId]
    )

    return result.rows
}
export const createGroupThread = async (groupId, movieId) => {
    const result = await pool.query(
        `INSERT INTO group_threads (group_id, movie_id)
         VALUES ($1, $2)
         ON CONFLICT (group_id, movie_id)
         DO UPDATE SET movie_id = EXCLUDED.movie_id
         RETURNING id, group_id, movie_id, created_at`,
        [groupId, movieId]
    )

    return result.rows[0]
}
export const ensureThreadMovie = async (movie) => {
    const result = await pool.query(
        `INSERT INTO movies (
             tmdb_id, title, overview, release_date, poster_path
         )
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (tmdb_id)
         DO UPDATE SET tmdb_id = EXCLUDED.tmdb_id
         RETURNING id, tmdb_id, title`,
        [
            movie.id,
            movie.title,
            movie.overview ?? null,
            movie.release_date || null,
            movie.poster_path ?? null
        ]
    )

    return result.rows[0]
}
export const deleteGroupThread = async (groupId, threadId, userId) => {
    const result = await pool.query(
        `DELETE FROM group_threads gt
         WHERE gt.group_id = $1
           AND gt.id = $2
           AND EXISTS (
               SELECT 1
               FROM group_members gm
               WHERE gm.group_id = gt.group_id
                 AND gm.user_id = $3
                 AND gm.role = 'owner'
                 AND gm.request_status = 'accepted'
           )
         RETURNING gt.id`,
        [groupId, threadId, userId]
    )

    return result.rows[0]
}