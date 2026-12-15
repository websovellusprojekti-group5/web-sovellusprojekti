import { createGroupList, getGroupLists, deleteGroupList } from '../models/GroupList.js'
import { getOneGroup } from '../models/Group.js'

export async function postGroupList(req, res, next) {
  const groupId = Number(req.params.id)
  const { name } = req.body ?? {}

  if (
    !Number.isInteger(groupId) ||
    groupId < 1 ||
    groupId > 2147483647
  ) {
    return res.status(400).json({
      message: 'Virheellinen ryhmän tunnus.'
    })
  }

  if (
    typeof name !== 'string' ||
    !name.trim() ||
    name.trim().length > 100
  ) {
    return res.status(400).json({
      message: 'Listan nimen tulee olla 1–100 merkkiä.'
    })
  }

  try {
    const list = await createGroupList(
      groupId, req.user.id, name.trim()
    )

    if (!list) {
      return res.status(403).json({
        message: 'Vain ryhmän omistaja voi luoda listoja.'
      })
    }

    res.status(201).json({ list })
  } catch (error) {
    next(error)
  }
}

export async function getLists(req, res, next) {
  const groupId = Number(req.params.id)

  if (!Number.isInteger(groupId) || groupId < 1 || groupId > 2147483647) {
    return res.status(400).json({
      message: 'Virheellinen ryhmän tunnus.'
    })
  }

  try {
    const group = await getOneGroup(groupId, req.user.id)

    if (!group?.is_member) {
      return res.status(403).json({
        message: 'Vain ryhmän jäsen voi nähdä listat.'
      })
    }

    const lists = await getGroupLists(groupId)
    res.json({ lists })
  } catch (error) {
    next(error)
  }
}

export async function removeGroupList(req, res, next) {
  const groupId = Number(req.params.id)
  const listId = Number(req.params.listId)

  if (![groupId, listId].every(id =>
    Number.isInteger(id) && id > 0 && id <= 2147483647
  )) {
    return res.status(400).json({ message: 'Virheellinen tunniste.' })
  }

  try {
    const deleted = await deleteGroupList(groupId, listId, req.user.id)

    if (!deleted) {
      return res.status(404).json({
        message: 'Listaa ei löydy tai sinulla ei ole poisto-oikeutta.'
      })
    }

    res.status(204).end()
  } catch (error) {
    next(error)
  }
}