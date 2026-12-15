import { pool } from './db.js'
import { insertMovieIntoList } from './Favorite.js'

export async function createGroupList(groupId, userId, name) {
  const result = await pool.query(
    `INSERT INTO lists (group_id, name, is_public)
     SELECT $1, $3, false
     WHERE EXISTS (
       SELECT 1
       FROM group_members
       WHERE group_id = $1
         AND user_id = $2
         AND role = 'owner'
         AND request_status = 'accepted'
     )
     RETURNING id, group_id, name`,
    [groupId, userId, name]
  )

  return result.rows[0]
}

export async function getGroupLists(groupId) {
  const result = await pool.query(
    `SELECT
       lists.id,
       lists.name,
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
     WHERE lists.group_id = $1
     GROUP BY lists.id
     ORDER BY lists.id DESC`,
    [groupId]
  )

  return result.rows
}

export async function addMovieToGroupList(userId, listId, movie) {
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const list = await client.query(
      `SELECT l.id
       FROM lists l
       JOIN group_members gm ON gm.group_id = l.group_id
       WHERE l.id = $1
         AND gm.user_id = $2
         AND gm.role = 'owner'
         AND gm.request_status = 'accepted'
       FOR UPDATE OF l
       FOR SHARE OF gm`,
      [listId, userId]
    )

    if (list.rowCount === 0) {
      await client.query('ROLLBACK')
      return null
    }

    const added = await insertMovieIntoList(client, listId, movie)

    await client.query('COMMIT')
    return added
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}
export async function removeMovieFromGroupList(userId, listId, tmdbId) {
    const result = await pool.query(
        `DELETE FROM list_movies lm
     USING movies m, lists l
     WHERE lm.movie_id = m.id
       AND lm.list_id = l.id
       AND l.id = $2
       AND m.tmdb_id = $3
       AND EXISTS (
         SELECT 1
         FROM group_members gm
         WHERE gm.group_id = l.group_id
           AND gm.user_id = $1
           AND gm.role = 'owner'
           AND gm.request_status = 'accepted'
       )
     RETURNING lm.movie_id`,
        [userId, listId, tmdbId]
    )

    return result.rowCount > 0
}

export async function deleteGroupList(groupId, listId, userId) {
  const result = await pool.query(
    `DELETE FROM lists l
     WHERE l.group_id = $1
       AND l.id = $2
       AND EXISTS (
         SELECT 1
         FROM group_members gm
         WHERE gm.group_id = l.group_id
           AND gm.user_id = $3
           AND gm.role = 'owner'
           AND gm.request_status = 'accepted'
       )
     RETURNING l.id`,
    [groupId, listId, userId]
  )

  return result.rowCount > 0
}