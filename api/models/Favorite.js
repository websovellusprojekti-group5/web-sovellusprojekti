import { pool } from './db.js'

export const favoriteListName = 'Suosikit'
const favoriteLockNamespace = 18473

async function ensureFavoriteList(client, userId) {
  await client.query(
    'SELECT pg_advisory_xact_lock($1, $2)',
    [favoriteLockNamespace, userId]
  )

  let listResult = await client.query(
    `SELECT id
     FROM lists
     WHERE user_id = $1 AND name = $2
     ORDER BY id
     LIMIT 1
     FOR UPDATE`,
    [userId, favoriteListName]
  )

  if (listResult.rowCount === 0) {
    listResult = await client.query(
      `INSERT INTO lists (user_id, name, is_public)
       VALUES ($1, $2, true)
       RETURNING id`,
      [userId, favoriteListName]
    )
  }

  return listResult.rows[0].id
}

export async function ensureFavoriteListForUser(userId) {
  const client = await pool.connect()

  try {
    await client.query('BEGIN')
    const listId = await ensureFavoriteList(client, userId)
    await client.query('COMMIT')
    return listId
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

export async function isMovieFavorited(userId, tmdbId) {
  const result = await pool.query(
    `SELECT EXISTS (
       SELECT 1
       FROM lists
       JOIN list_movies ON list_movies.list_id = lists.id
       JOIN movies ON movies.id = list_movies.movie_id
       WHERE lists.user_id = $1
         AND lists.name = $2
         AND movies.tmdb_id = $3
     ) AS is_favorite`,
    [userId, favoriteListName, tmdbId]
  )

  return result.rows[0].is_favorite
}

export async function insertMovieIntoList(client, listId, movie) {
  const result = await client.query(
    `WITH saved_movie AS (
       INSERT INTO movies (tmdb_id, title, overview, release_date, poster_path)
       VALUES ($2, $3, $4, $5, $6)
       ON CONFLICT (tmdb_id) DO UPDATE SET
         title = EXCLUDED.title,
         overview = EXCLUDED.overview,
         release_date = EXCLUDED.release_date,
         poster_path = EXCLUDED.poster_path
       RETURNING id
     )
     INSERT INTO list_movies (list_id, movie_id)
     SELECT $1, saved_movie.id FROM saved_movie
     ON CONFLICT (list_id, movie_id) DO NOTHING
     RETURNING movie_id`,
    [
      listId,
      movie.id,
      movie.title,
      movie.overview || null,
      movie.release_date || null,
      movie.poster_path || null
    ]
  )

  return result.rowCount > 0
}

export async function addMovieToUserList(userId, listId, movie) {
  const client = await pool.connect()

  try {
    await client.query('BEGIN')
    const listResult = await client.query(
      `SELECT id
       FROM lists
       WHERE id = $1 AND user_id = $2
       FOR UPDATE`,
      [listId, userId]
    )

    if (listResult.rowCount === 0) {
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

export async function removeMovieFromUserList(userId, listId, tmdbId) {
  const client = await pool.connect()

  try {
    await client.query('BEGIN')
    const listResult = await client.query(
      `SELECT id
       FROM lists
       WHERE id = $1 AND user_id = $2
       FOR UPDATE`,
      [listId, userId]
    )

    if (listResult.rowCount === 0) {
      await client.query('ROLLBACK')
      return null
    }

    const result = await client.query(
      `DELETE FROM list_movies
       USING movies
       WHERE list_movies.list_id = $1
         AND list_movies.movie_id = movies.id
         AND movies.tmdb_id = $2
       RETURNING list_movies.movie_id`,
      [listId, tmdbId]
    )

    await client.query('COMMIT')
    return result.rowCount > 0
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

export async function addMovieToFavorites(userId, movie) {
  const client = await pool.connect()

  try {
    await client.query('BEGIN')
    const listId = await ensureFavoriteList(client, userId)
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

export async function removeMovieFromFavorites(userId, tmdbId) {
  const client = await pool.connect()

  try {
    await client.query('BEGIN')
    await client.query(
      'SELECT pg_advisory_xact_lock($1, $2)',
      [favoriteLockNamespace, userId]
    )
    const result = await client.query(
      `DELETE FROM list_movies
       USING lists, movies
       WHERE list_movies.list_id = lists.id
         AND list_movies.movie_id = movies.id
         AND lists.user_id = $1
         AND lists.name = $2
         AND movies.tmdb_id = $3
       RETURNING list_movies.movie_id`,
      [userId, favoriteListName, tmdbId]
    )

    await client.query('COMMIT')
    return result.rowCount > 0
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}
