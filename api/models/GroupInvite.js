import { randomBytes, createHash } from 'node:crypto'
import { pool } from './db.js'

function hashToken(token) {
    return createHash('sha256')
        .update(token)
        .digest('hex')
}

export async function createGroupInvite(groupId, userId) {
    const token = randomBytes(32).toString('hex')
    const tokenHash = hashToken(token)

    const result = await pool.query(
        `INSERT INTO group_invites (
            group_id,
            token_hash,
            expires_at
        )
        SELECT g.id, $3, CURRENT_TIMESTAMP + INTERVAL '7 days'
        FROM groups g
        WHERE g.id = $1
          AND EXISTS (
              SELECT 1
              FROM group_members gm
              WHERE gm.group_id = g.id
                AND gm.user_id = $2
                AND gm.role = 'owner'
                AND gm.request_status = 'accepted'
          )
        RETURNING id, group_id, expires_at`,
        [groupId, userId, tokenHash]
    )

    const invite = result.rows[0]

    if (!invite) {
        return null
    }

    return {
        ...invite,
        token
    }
}

export async function getGroupInvite(token) {
    if (
        typeof token !== 'string' ||
        !/^[a-f0-9]{64}$/.test(token)
    ) {
        return null
    }

    const result = await pool.query(
        `SELECT
            gi.group_id,
            gi.expires_at,
            g.name,
            g.description
        FROM group_invites gi
        JOIN groups g ON g.id = gi.group_id
        WHERE gi.token_hash = $1
          AND gi.revoked_at IS NULL
          AND gi.expires_at > CURRENT_TIMESTAMP`,
        [hashToken(token)]
    )

    return result.rows[0] ?? null
}

export async function requestGroupMembershipWithInvite(token, userId) {
    if (
        typeof token !== 'string' ||
        !/^[a-f0-9]{64}$/.test(token)
    ) {
        return null
    }

    const result = await pool.query(
        `INSERT INTO group_members (
            group_id,
            user_id,
            role,
            request_status
        )
        SELECT gi.group_id, $2, 'member', 'pending'
        FROM group_invites gi
        WHERE gi.token_hash = $1
          AND gi.revoked_at IS NULL
          AND gi.expires_at > CURRENT_TIMESTAMP
        ON CONFLICT (group_id, user_id)
        DO UPDATE SET
            request_status = CASE
                WHEN group_members.request_status = 'rejected'
                     AND group_members.role = 'member'
                THEN 'pending'
                ELSE group_members.request_status
            END
        RETURNING group_id, user_id, request_status`,
        [hashToken(token), userId]
    )

    return result.rows[0] ?? null
}