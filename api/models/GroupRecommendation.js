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

export async function createGroupRecommendation(groupId, userId, movie, comment = '' ) {
    const client = await pool.connect()
    try {
        await client.query('BEGIN')

        const membership = await client.query(
            `SELECT 1
            FROM group_members
            WHERE group_id = $1 AND user_id = $2 AND request_status = 'accepted'
            FOR SHARE`,
            [groupId, userId]
        )

        if (membership.rowCount === 0) {
            const error = new Error('Vain ryhmän jäsenet voivat tehdä suosituksia.')
            error.status = 403
            throw error
        }

            const movieResult = await client.query(
      `INSERT INTO movies
         (tmdb_id, title, overview, release_date, poster_path)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (tmdb_id)
       DO UPDATE SET title = EXCLUDED.title
       RETURNING id`,
      [
        movie.id,
        movie.title,
        movie.overview || null,
        movie.release_date || null,
        movie.poster_path || null,
      ]
    )

    const result = await client.query(
      `INSERT INTO group_recommendations
         (group_id, user_id, movie_id, comment)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (group_id, user_id, movie_id) DO NOTHING
       RETURNING id, group_id, user_id, movie_id, comment, created_at`,
      [groupId, userId, movieResult.rows[0].id, comment]
    )

    if (result.rowCount === 0) {
      const error = new Error(
        'Olet jo suositellut tätä elokuvaa tälle ryhmälle.'
      )
      error.status = 409
      throw error
    }

    await client.query('COMMIT')
    return result.rows[0]
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

export async function deleteGroupRecommendation(groupId, recommendationId, userId) {
  const result = await pool.query(
    `DELETE FROM group_recommendations gr
    WHERE gr.group_id = $1
      AND gr.id = $2
      AND EXISTS (
        SELECT 1
        FROM group_members gm
        WHERE gm.group_id = gr.group_id
          AND gm.user_id = $3
          AND gm.request_status = 'accepted'
          AND (
            gr.user_id = $3
            OR gm.role = 'owner'
            )
          )
        RETURNING gr.id`,
        [groupId, recommendationId, userId]
  )

  return result.rows[0]
}