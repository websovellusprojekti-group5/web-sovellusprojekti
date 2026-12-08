export default function ProfileHeader({ user }) {
    return (
        <header className="profile-header">
            <div className="profile-avatar" aria-hidden="true">
                {Array.from(user.username?.trim() || '?')[0].toLocaleUpperCase('fi-FI')}
            </div>
            <div className="profile-info">
                <h1>{user.username}</h1>
            </div>
        </header>
    )
}
