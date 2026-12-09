import { pool } from './db.js'

export const createGroupMessage = async (
    groupId,
    userId,
    message,
    threadId = null
) => {
    const result = await pool.query(
        `INSERT INTO group_chat (group_id, user_id, message, thread_id)
         SELECT gm.group_id, gm.user_id, $3, $4::integer
         FROM group_members gm
         WHERE gm.group_id = $1
           AND gm.user_id = $2
           AND gm.request_status = 'accepted'
           AND (
               $4::integer IS NULL
               OR EXISTS (
                   SELECT 1
                   FROM group_threads gt
                   WHERE gt.id = $4::integer
                     AND gt.group_id = gm.group_id
               )
           )
         RETURNING id, group_id, user_id, message, thread_id, sent_time`,
        [groupId, userId, message, threadId]
    )

    return result.rows[0]
}

export const getGroupMessages = async (
    groupId,
    userId,
    lastMessageId = 0,
    threadId = null
) => {
    const result = await pool.query(
        `SELECT gc.id, gc.user_id, gc.message,
                gc.thread_id, gc.sent_time, u.username
         FROM group_chat gc
         JOIN users u ON u.id = gc.user_id
         WHERE gc.group_id = $1
           AND gc.id > $3
           AND gc.thread_id IS NOT DISTINCT FROM $4::integer
           AND EXISTS (
               SELECT 1
               FROM group_members gm
               WHERE gm.group_id = $1
                 AND gm.user_id = $2
                 AND gm.request_status = 'accepted'
           )
         ORDER BY gc.sent_time ASC, gc.id ASC`,
        [groupId, userId, lastMessageId, threadId]
    )

    return result.rows
}
