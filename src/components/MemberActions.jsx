import { useState } from 'react'

export default function MemberActions({ member, canManage, onRemove }) {
    const [open, setOpen] = useState(false)

    const canRemove = canManage && member.role !== 'owner'

  return (
    <div>
    <button type="button" aria-expanded={open} 
        onClick={()=> setOpen(previous => !previous)}>
        {member.username}
    </button>

    {open && (
        <div>
            {canRemove ? (
                <button type="button" onClick={()=>{
                    setOpen(false)
                    onRemove(member)
                }}>
                    Poista ryhmästä
                </button>
            ) : (
                <p>Ei toimintoja.</p>
            )}
        </div>
    )}
    </div>
  )
}
