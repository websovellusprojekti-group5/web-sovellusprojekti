import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'



export default function MemberActions({ member, canManage, onPromote, onRemove, disabled }) {
    const [open, setOpen] = useState(false)
    const containerRef = useRef(null)
    const buttonRef = useRef(null)
    const canRemove = canManage && member.role !== 'owner'
    const canPromote = canManage && member.role !== 'owner'

    useEffect(()=> {
        if (!open) return

        function handlePointerDown(event) {
            if(!containerRef.current?.contains(event.target)) {
                setOpen(false)
            }
        }

        function handleKeyDown(event) {
            if (event.key === 'Escape') {
                setOpen(false)
                buttonRef.current?.focus()
            }
        }

        document.addEventListener('pointerdown', handlePointerDown)
        document.addEventListener('keydown', handleKeyDown)

        return () => {
            document.removeEventListener('pointerdown', handlePointerDown)
            document.removeEventListener('keydown', handleKeyDown)
        }
    }, [open])

  return (
    <div ref={containerRef} className="member-actions">
    <button ref={buttonRef} 
    className="member-name"
    type="button" 
    aria-expanded={open} 
    disabled={disabled}
        onClick={()=> setOpen(previous => !previous)}>
        {member.username}
    </button>

    {open && (
        <div className="member-actions-panel">
            <Link
                to={`/users/${member.id}/lists`}
                onClick={() => setOpen(false)}
            >
                Näytä listat
            </Link>
            <Link
                to={`/users/${member.id}/reviews`}
                onClick={() => setOpen(false)}
            >
                Näytä arvostelut
            </Link>
            {canPromote && (
                <button type="button" 
                disabled={disabled}
                 onClick={()=>{
                    setOpen(false)
                    onPromote(member)
                }}>
                    Anna omistajaoikeudet
                </button>
            )}

            {canRemove && (
                <button type="button"
                 className="member-action-danger"
                  disabled={disabled} 
                  onClick={()=>{
                    setOpen(false)
                    onRemove(member)
                }}>
                    Poista ryhmästä
                </button>
            )}

        </div>
    )}
    </div>
  )
}
