import type { DragEvent } from 'react'

/** Props that make an element draggable onto a BoardColumn. */
export const draggableCard = (id: number) => ({
  draggable: true,
  onDragStart: (event: DragEvent) => {
    event.dataTransfer.setData('text/plain', String(id))
    event.dataTransfer.effectAllowed = 'move'
  },
})
