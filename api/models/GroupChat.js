import { pool } from './db.js'

export const createGroupMessage = async (groupId, userId, message) => {
    const result = await pool.query(
        `INSERT INTO group_chat (group_id, user_id, message)
         SELECT group_id, user_id, $3
         FROM group_members
         WHERE group_id = $1
           AND user_id = $2
           AND request_status = 'accepted'
         RETURNING id, group_id, user_id, message, sent_time`,
        [groupId, userId, message]
    )

    return result.rows[0]
}

export const getGroupMessages = async (groupId, userId, lastMessageId = 0) => {
    const result = await pool.query(
        `SELECT gc.id, gc.user_id, gc.message,
                gc.sent_time, u.username
         FROM group_chat gc
         JOIN users u ON u.id = gc.user_id
         WHERE gc.group_id = $1
              AND gc.id > $3
           AND EXISTS (
               SELECT 1
               FROM group_members gm
               WHERE gm.group_id = $1
                 AND gm.user_id = $2
                 AND gm.request_status = 'accepted'
           )
         ORDER BY gc.sent_time ASC, gc.id ASC`,
        [groupId, userId, lastMessageId]
    )

    return result.rows
}