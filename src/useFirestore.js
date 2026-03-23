import { useState, useEffect } from 'react'
import {
  collection,
  query,
  orderBy,
  onSnapshot,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  serverTimestamp,
  getDocs,
  arrayUnion,
  arrayRemove,
} from 'firebase/firestore'
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage'
import { db, storage } from './firebase'

const DEFAULT_COLUMNS = [
  { id: 'todo', title: 'To Do', order: 0 },
  { id: 'in-progress', title: 'In Progress', order: 1 },
  { id: 'done', title: 'Done', order: 2 },
]

const DEFAULT_BOARDS = [
  { id: 'work', name: 'Work', order: 0 },
  { id: 'personal', name: 'Personal', order: 1 },
]

// ── Boards ──

export function useBoards() {
  const [boards, setBoards] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const boardsRef = collection(db, 'boards')
    const q = query(boardsRef, orderBy('order'))

    const unsub = onSnapshot(q, async (snap) => {
      // Seed defaults if the boards collection has no docs with a 'name' field
      const docsWithName = snap.docs.filter((d) => d.data().name)
      if (docsWithName.length === 0) {
        const batch = writeBatch(db)
        for (const b of DEFAULT_BOARDS) {
          const bRef = doc(db, 'boards', b.id)
          batch.set(bRef, { name: b.name, order: b.order }, { merge: true })
        }
        await batch.commit()
      } else {
        setBoards(docsWithName.map((d) => ({ id: d.id, ...d.data() })))
        setLoading(false)
      }
    })

    return unsub
  }, [])

  return { boards, loading }
}

export async function addBoard(name, existingBoards) {
  const maxOrder = existingBoards.length > 0
    ? Math.max(...existingBoards.map((b) => b.order))
    : -1
  const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
  const boardRef = doc(db, 'boards', id)
  await setDoc(boardRef, { name, order: maxOrder + 1 }, { merge: true })
  return id
}

export async function deleteBoard(boardId) {
  // Delete all columns and cards under this board
  const colSnap = await getDocs(collection(db, 'boards', boardId, 'columns'))
  const cardSnap = await getDocs(collection(db, 'boards', boardId, 'cards'))
  const batch = writeBatch(db)
  colSnap.docs.forEach((d) => batch.delete(d.ref))
  cardSnap.docs.forEach((d) => batch.delete(d.ref))
  batch.delete(doc(db, 'boards', boardId))
  await batch.commit()
}

// ── Columns ──

export function useColumns(boardId) {
  const [columns, setColumns] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const colRef = collection(db, 'boards', boardId, 'columns')
    const q = query(colRef, orderBy('order'))

    const unsub = onSnapshot(q, async (snap) => {
      if (snap.empty) {
        const batch = writeBatch(db)
        for (const col of DEFAULT_COLUMNS) {
          const ref = doc(db, 'boards', boardId, 'columns', col.id)
          batch.set(ref, { title: col.title, order: col.order })
        }
        await batch.commit()
      } else {
        setColumns(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
        setLoading(false)
      }
    })

    return unsub
  }, [boardId])

  return { columns, loading }
}

export function useCards(boardId) {
  const [cards, setCards] = useState([])

  useEffect(() => {
    const cardRef = collection(db, 'boards', boardId, 'cards')
    const q = query(cardRef, orderBy('order'))

    const unsub = onSnapshot(q, (snap) => {
      setCards(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    })

    return unsub
  }, [boardId])

  return cards
}

export async function addCard(boardId, columnId, title, existingCards) {
  const cardsInCol = existingCards.filter((c) => c.columnId === columnId)
  const maxOrder = cardsInCol.length > 0
    ? Math.max(...cardsInCol.map((c) => c.order))
    : -1

  const ref = doc(collection(db, 'boards', boardId, 'cards'))
  await setDoc(ref, {
    title,
    notes: '',
    label: null,
    columnId,
    order: maxOrder + 1,
    createdAt: serverTimestamp(),
  })
}

export async function updateCard(boardId, cardId, data) {
  const ref = doc(db, 'boards', boardId, 'cards', cardId)
  await updateDoc(ref, data)
}

export async function deleteCard(boardId, cardId) {
  const ref = doc(db, 'boards', boardId, 'cards', cardId)
  await deleteDoc(ref)
}

export async function updateColumn(boardId, columnId, data) {
  const ref = doc(db, 'boards', boardId, 'columns', columnId)
  await updateDoc(ref, data)
}

export async function addColumn(boardId, title, existingColumns) {
  const maxOrder = existingColumns.length > 0
    ? Math.max(...existingColumns.map((c) => c.order))
    : -1

  const ref = doc(collection(db, 'boards', boardId, 'columns'))
  await setDoc(ref, { title, order: maxOrder + 1 })
}

export async function deleteColumn(boardId, columnId) {
  // Delete all cards in the column first
  const cardsRef = collection(db, 'boards', boardId, 'cards')
  const snap = await getDocs(cardsRef)
  const batch = writeBatch(db)

  snap.docs
    .filter((d) => d.data().columnId === columnId)
    .forEach((d) => batch.delete(d.ref))

  batch.delete(doc(db, 'boards', boardId, 'columns', columnId))
  await batch.commit()
}

export async function reorderCards(boardId, updates) {
  const batch = writeBatch(db)
  for (const { id, columnId, order } of updates) {
    const ref = doc(db, 'boards', boardId, 'cards', id)
    batch.update(ref, { columnId, order })
  }
  await batch.commit()
}

export async function reorderColumns(boardId, updates) {
  const batch = writeBatch(db)
  for (const { id, order } of updates) {
    const ref = doc(db, 'boards', boardId, 'columns', id)
    batch.update(ref, { order })
  }
  await batch.commit()
}

// ── File attachments ──

export async function uploadAttachment(boardId, cardId, file) {
  const safeName = `${Date.now()}_${file.name}`
  const storageRef = ref(storage, `boards/${boardId}/cards/${cardId}/${safeName}`)
  await uploadBytes(storageRef, file)
  const url = await getDownloadURL(storageRef)
  const attachment = { name: file.name, url, path: storageRef.fullPath, type: file.type }

  const cardRef = doc(db, 'boards', boardId, 'cards', cardId)
  await updateDoc(cardRef, { attachments: arrayUnion(attachment) })
  return attachment
}

export async function removeAttachment(boardId, cardId, attachment) {
  try {
    const storageRef = ref(storage, attachment.path)
    await deleteObject(storageRef)
  } catch (e) {
    // File may already be deleted from storage
  }
  const cardRef = doc(db, 'boards', boardId, 'cards', cardId)
  await updateDoc(cardRef, { attachments: arrayRemove(attachment) })
}
