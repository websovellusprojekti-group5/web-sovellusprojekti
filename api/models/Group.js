import { pool } from './db.js'

export const createGroup = async ({
    name,
    description,
    isPublic,
    userId
}) => {
    const client = await pool.connect()

    try {
        await client.query('BEGIN')

        const result = await client.query(
            `INSERT INTO groups (name, description, is_public)
            VALUES ($1,$2,$3)
            RETURNING id, name, description, is_public, created_at`,
            [name, description, isPublic]
        )

        const group = result.rows[0]

        await client.query(
            `INSERT INTO group_members (group_id, user_id, role, request_status, joined_at)
            VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)`,
            [group.id, userId, 'owner', 'accepted']
        )

        await client.query('COMMIT')

        return group
    } catch (error) {
        await client.query('ROLLBACK')
        throw error
    } finally {
        client.release()
    }
}

export const getPublicGroups = async () => {
    const result = await pool.query(
        `SELECT id, name, description, is_public, created_at
        FROM groups WHERE is_public = true
        ORDER BY created_at DESC, id DESC`
    )

    return result.rows
}

export const getOneGroup = async (groupId, userId) => {
    const result = await pool.query(
        `SELECT g.id, g.name, g.description,
                g.is_public, g.created_at,
                EXISTS (
                    SELECT 1
                    FROM group_members gm
                    WHERE gm.group_id = g.id
                      AND gm.user_id = $2
                      AND gm.role = 'owner'
                      AND gm.request_status = 'accepted'
                ) AS can_edit,
                 EXISTS (
                     SELECT 1
                    FROM group_members gm
                    WHERE gm.group_id = g.id
                        AND gm.user_id = $2
                        AND gm.request_status = 'accepted'
                 ) AS is_member,
                 (
                    SELECT gm.request_status
                    FROM group_members gm
                    WHERE gm.group_id = g.id
                      AND gm.user_id = $2
                ) AS membership_status,
                COALESCE(
                    (
                        SELECT json_agg(
                            json_build_object(
                                'id', u.id,
                                'username', u.username,
                                'role', gm.role
                            )
                            ORDER BY
                                CASE WHEN gm.role = 'owner' THEN 0 ELSE 1 END,
                                u.username,
                                u.id
                        )
                        FROM group_members gm
                        JOIN users u ON u.id = gm.user_id
                        WHERE gm.group_id = g.id
                        AND gm.request_status = 'accepted'
                    ),
                    '[]'::json
                ) AS members
                        FROM groups g
                        WHERE g.id = $1
                        AND (
                            g.is_public = true
                            OR EXISTS (
                                SELECT 1
                                FROM group_members gm
                                WHERE gm.group_id = g.id
                                    AND gm.user_id = $2
                                    AND gm.request_status = 'accepted'
                            )
                        )`,
        [groupId, userId]
    )

    return result.rows[0]
}

export const updateGroup = async ({
    groupId,
    userId,
    name,
    description,
    isPublic
}) => {
    const result = await pool.query(
        `UPDATE groups g 
            SET name =  COALESCE($3, g.name),
                description = COALESCE($4, g.description),
                is_public = COALESCE($5, g.is_public)
            WHERE g.id = $1
                AND EXISTS (
                    SELECT 1
                    FROM group_members gm
                    WHERE gm.group_id = g.id
                        AND gm.user_id = $2
                        AND gm.role = 'owner'
                        AND gm.request_status = 'accepted'
            )
        RETURNING g.id, g.name, g.description, g.is_public, g.created_at`,
        [
            groupId,
            userId,
            name ?? null,
            description ?? null,
            isPublic ?? null
        ]
    )

    return result.rows[0]
}

export const deleteGroup = async (groupId, userId) => {
    const result = await pool.query(
        `DELETE FROM groups g
        WHERE g.id = $1
        AND EXISTS (
            SELECT 1
            FROM group_members gm
            WHERE gm.group_id = g.id
                AND gm.user_id = $2
                AND gm.role = 'owner'
                AND gm.request_status = 'accepted'
    )
    RETURNING g.id`, [groupId, userId]
    )
    return result.rows[0]
}

export const getOwnedGroups = async (userId) => {
    const result = await pool.query(
        `SELECT g.id, g.name, g.description,
                g.is_public, g.created_at
         FROM groups g
         JOIN group_members gm ON gm.group_id = g.id
         WHERE gm.user_id = $1
           AND gm.role = 'owner'
           AND gm.request_status = 'accepted'
         ORDER BY g.created_at DESC, g.id DESC`,
        [userId]
    )

    return result.rows
}
export const getUserGroups = async (userId) => {
    const result = await pool.query(
        `SELECT g.id, g.name, g.description,
                g.is_public, g.created_at
            FROM groups g
            JOIN group_members gm ON gm.group_id = g.id
            WHERE gm.user_id = $1
                AND gm.request_status = 'accepted'
            ORDER BY
                CASE WHEN gm.role = 'owner' THEN 0 ELSE 1 END,
                g.created_at DESC,
                g.id DESC`,
        [userId]
    )
    return result.rows
}
export const deleteGroupIfEmpty = async (client, groupId) => {
    const result = await client.query(
        `DELETE FROM groups AS g
        WHERE g.id = $1
        AND NOT EXISTS (
            SELECT 1
            FROM group_members AS gm
            WHERE gm.group_id = g.id
                AND gm.request_status = 'accepted'
         )
        RETURNING g.id`,
        [groupId]
    )
    return result.rowCount > 0
}
export const leaveGroup = async (groupId, userId) => {
    const client = await pool.connect()

    try {
        await client.query('BEGIN')

        const groupResult = await client.query(
            `SELECT id
            FROM GROUPS
            WHERE id = $1
            FOR UPDATE`,
            [groupId]
        )
        if (groupResult.rowCount === 0) {
            await client.query('ROLLBACK')
            return { status: 'not_found' }
        }
        const membershipResult = await client.query(
            `SELECT role
            FROM group_members
            WHERE group_id = $1
                AND user_id = $2
                AND request_status = 'accepted'`,
            [groupId, userId]
        )
        if (membershipResult.rowCount === 0) {
            await client.query('ROLLBACK')
            return { status: 'not_found' }
        }
        const membership = membershipResult.rows[0]

        if (membership.role === 'owner') {
            const remainingResult = await client.query(
                `SELECT
                    COUNT(*)::int AS members,
                    COUNT(*) FILTER (
                        WHERE role = 'owner'
                        )::int AS owners
                FROM group_members
                WHERE group_id = $1
                  AND user_id <> $2
                  AND request_status = 'accepted'`,
                [groupId, userId]
            )
            const remaining = remainingResult.rows[0]
            if (remaining.members > 0 && remaining.owners === 0) {
                await client.query('ROLLBACK')
                return { status: 'owner_required' }
            }
        }

        await client.query(
            `DELETE FROM group_members
             WHERE group_id = $1
               AND user_id = $2`,
            [groupId, userId]
        )

        const groupDeleted = await deleteGroupIfEmpty(client, groupId)

        await client.query('COMMIT')

        return {
            status: 'left',
            groupDeleted,
        }
    } catch (error) {
        await client.query('ROLLBACK')
        throw error
    } finally {
        client.release()
    }
}

export const createJoinRequest = async (groupId, userId) => {
    const result = await pool.query(
        `INSERT INTO group_members (group_id, user_id, role, request_status)
         SELECT id, $2, 'member', 'pending'
         FROM groups
         WHERE id = $1 AND is_public = true
         ON CONFLICT (group_id, user_id)
         DO UPDATE SET request_status = 'pending'
         WHERE group_members.request_status = 'rejected'
         AND group_members.role = 'member'
         RETURNING group_id, user_id, request_status`,
        [groupId, userId]
    )

    return result.rows[0]
}

export const cancelJoinRequest = async (groupId, userId) => {
    const result = await pool.query(
        `DELETE FROM group_members
         WHERE group_id = $1
           AND user_id = $2
           AND request_status = 'pending'
         RETURNING group_id, user_id`,
        [groupId, userId]
    )

    return result.rows[0]
}

export const getPendingJoinRequests = async (groupId, userId) => {
    const result = await pool.query(
        `SELECT u.id, u.username
         FROM group_members gm
         JOIN users u ON u.id = gm.user_id
         WHERE gm.group_id = $1
           AND gm.request_status = 'pending'
           AND EXISTS (
               SELECT 1
               FROM group_members owner
               WHERE owner.group_id = $1
                 AND owner.user_id = $2
                 AND owner.role = 'owner'
                 AND owner.request_status = 'accepted'
           )
         ORDER BY u.username, u.id`,
        [groupId, userId]
    )

    return result.rows
}

export const decideJoinRequest = async (groupId, ownerId, requesterId, status) => {
    if (!['accepted', 'rejected'].includes(status)) {
        throw new Error('Virheellinen liittymispyynnön tila')
    }

    const result = await pool.query(
        `UPDATE group_members gm
         SET request_status = $4,
            joined_at = CASE
            WHEN $4::varchar = 'accepted' THEN CURRENT_TIMESTAMP
            ELSE NULL
         END
         WHERE gm.group_id = $1
           AND gm.user_id = $3
           AND gm.request_status = 'pending'
           AND EXISTS (
               SELECT 1
               FROM group_members owner
               WHERE owner.group_id = $1
                 AND owner.user_id = $2
                 AND owner.role = 'owner'
                 AND owner.request_status = 'accepted'
           )
         RETURNING gm.user_id, gm.request_status`,
        [groupId, ownerId, requesterId, status]
    )
    return result.rows[0]
}

export const getGroupReviews = async (groupId) => {
    const result = await pool.query(
        `SELECT
            r.id,
            r.user_id,
            u.username,
            m.tmdb_id,
            m.title,
            m.poster_path,
            r.rating,
            r.comment,
            r.created_at
        FROM group_members gm
        JOIN users u ON u.id = gm.user_id
        JOIN reviews r ON r.user_id = gm.user_id
        JOIN movies m ON m.id = r.movie_id
        WHERE gm.group_id = $1
            AND gm.request_status = 'accepted'
        ORDER BY r.created_at DESC, r.id DESC`,
        [groupId]
    )
    return result.rows
}

export const removedGroupMember = async (groupId, ownerId, memberId) => {
    const result = await pool.query(
    `DELETE FROM group_members AS member 
        WHERE member.group_id = $1
        AND member.user_id = $3
        AND member.role = 'member'
        AND member.request_status = 'accepted'
        AND EXISTS (
            SELECT 1 FROM group_members AS owner
            WHERE owner.group_id = member.group_id
                AND owner.user_id = $2
                AND owner.role = 'owner'
                AND owner.request_status = 'accepted'
        )
        RETURNING member.group_id, member.user_id`,
        [groupId, ownerId, memberId]
    )

    return result.rows[0]

}

export const grantGroupOwnership = async (groupId, ownerId, memberId) => {
    const result = await pool.query(
        `UPDATE group_members AS member
         SET role = 'owner'
         WHERE member.group_id = $1
            AND member.user_id = $3
            AND member.role = 'member'
            AND member.request_status = 'accepted'
            AND EXISTS (
                SELECT 1
                FROM group_members AS owner
                WHERE owner.group_id = member.group_id
                    AND owner.user_id = $2
                    AND owner.role = 'owner'
                    AND owner.request_status = 'accepted')
            RETURNING member.group_id, member.user_id, member.role`,
            [groupId, ownerId, memberId]
    )
    return result.rows[0]
}