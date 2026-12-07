import { pool } from './db.js'

export async function getGroupRecommendations(groupId) {
  const result = await pool.query(
    `SELECT
        gr.id,
        gr.user_id,
        gr.comment,
        gr.created_at,
        u.username,
        m.tmdb_id,
        m.title,
        m.poster_path
    FROM group_recommendations gr
    JOIN users u ON u.id = gr.user_id
    JOIN movies m ON m.id = gr.movie_id
    WHERE gr.group_id = $1
    ORDER BY gr.created_at DESC, gr.id DESC`,
    [groupId]
  )
  return result.rows
}

