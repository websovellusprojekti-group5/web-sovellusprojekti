import MemberActions from '../MemberActions'

export default function GroupMembers({
    members,
    canManage,
    onPromote,
    onRemove,
    busy
}) {
    return (
        <aside className="group-members" aria-labelledby="members-heading">
            <h2 id="members-heading">
                Jäsenet ({members.length})
            </h2>

            {members.length === 0 ? (
                <p>Ryhmässä ei ole vielä jäseniä.</p>
            ) : (
                <ul className="group-members-list">
                    {members.map(member => (
                        <li key={member.id}>
                            <MemberActions
                                member={member}
                                canManage={canManage}
                                onPromote={onPromote}
                                onRemove={onRemove}
                                disabled={busy}
                            />
                            <span>
                                {member.role === 'owner'
                                    ? 'Omistaja'
                                    : 'Jäsen'}
                            </span>
                        </li>
                    ))}
                </ul>
            )}
        </aside>
    )
}