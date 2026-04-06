import React from 'react';
import { Link } from 'react-router-dom';
import {
    FiUsers, FiUserPlus, FiGrid, FiRefreshCw, FiExternalLink
} from 'react-icons/fi';
import { MdVerified } from 'react-icons/md';

const ProfileCard = ({ profile, onRefresh, refreshing, onDelete }) => {
    const formatNumber = (num) => {
        if (!num || num === 0) return '0';
        if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
        if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
        return num.toString();
    };

    const handleImageError = (e) => {
        e.target.style.display = 'none';
        const placeholder = e.target.nextElementSibling;
        if (placeholder) {
            placeholder.style.display = 'flex';
        }
    };

    return (
        <div className="profile-card">
            <div className="profile-card-header">
                <div className="profile-avatar">
                    {profile.profile_pic_url ? (
                        <>
                            <img
                                src={profile.profile_pic_url}
                                alt={profile.username}
                                onError={handleImageError}
                                crossOrigin="anonymous"
                            />
                            <div className="avatar-placeholder" style={{ display: 'none' }}>
                                {profile.username?.charAt(0).toUpperCase()}
                            </div>
                        </>
                    ) : (
                        <div className="avatar-placeholder">
                            {profile.username?.charAt(0).toUpperCase()}
                        </div>
                    )}
                </div>
                <div className="profile-info">
                    <h3>
                        @{profile.username}
                        {(profile.is_verified === 1 || profile.is_verified === '1') && (
                            <MdVerified className="verified-badge" />
                        )}
                    </h3>
                    <p className="full-name">{profile.full_name || profile.username}</p>
                </div>
            </div>

            <div className="profile-stats">
                <div className="stat">
                    <FiUsers />
                    <div>
                        <strong>{formatNumber(profile.followers_count)}</strong>
                        <span>Seguidores</span>
                    </div>
                </div>
                <div className="stat">
                    <FiUserPlus />
                    <div>
                        <strong>{formatNumber(profile.following_count)}</strong>
                        <span>Seguindo</span>
                    </div>
                </div>
                <div className="stat">
                    <FiGrid />
                    <div>
                        <strong>{formatNumber(profile.posts_count)}</strong>
                        <span>Posts</span>
                    </div>
                </div>
            </div>

            <div className="profile-card-actions">
                <Link to={`/profile/${profile.id}`} className="btn btn-primary btn-sm">
                    <FiExternalLink /> Detalhes
                </Link>
                <button
                    className="btn btn-secondary btn-sm"
                    onClick={onRefresh}
                    disabled={refreshing}
                >
                    <FiRefreshCw className={refreshing ? 'spinning' : ''} />
                    {refreshing ? 'Atualizando...' : 'Atualizar'}
                </button>
                {onDelete && (
                    <button 
                        className="btn btn-danger btn-sm" 
                        onClick={onDelete}
                        type="button"
                    >
                        Excluir
                    </button>
                )}
            </div>
        </div>
    );
};

export default ProfileCard;