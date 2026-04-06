import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
    FiArrowLeft, FiRefreshCw, FiCalendar, FiClock,
    FiUsers, FiUserPlus, FiGrid, FiHeart, FiMessageCircle,
    FiHash, FiTrendingUp, FiExternalLink, FiMail, FiPhone, FiMapPin,
    FiImage, FiInstagram
} from 'react-icons/fi';
import { MdVerified } from 'react-icons/md';
import {
    LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
    XAxis, YAxis, CartesianGrid, Tooltip, Legend,
    ResponsiveContainer, AreaChart, Area
} from 'recharts';
import { getProfileDetails, fetchInstagramData } from '../services/api';
import { toast } from 'react-toastify';

const COLORS = [
    '#8B5CF6', '#06B6D4', '#10B981', '#F59E0B',
    '#EF4444', '#EC4899', '#6366F1', '#14B8A6'
];

const ProfileDetail = () => {
    const { id } = useParams();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [activeTab, setActiveTab] = useState('overview');
    const [monthFilter, setMonthFilter] = useState('');

    const loadProfileDetails = useCallback(async () => {
        try {
            setLoading(true);
            const response = await getProfileDetails(id);
            if (response.data.success) {
                setData(response.data.data);
            } else {
                toast.error('Erro ao carregar detalhes do perfil');
            }
        } catch (error) {
            toast.error('Erro de conexão ao carregar detalhes');
            console.error('Profile details error:', error);
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        loadProfileDetails();
    }, [loadProfileDetails]);

    const handleRefresh = async () => {
        try {
            setRefreshing(true);
            toast.info('Atualizando dados do perfil...');
            
            const response = await fetchInstagramData(data.profile.username, id);
            
            if (response.data.success) {
                toast.success('Dados atualizados com sucesso!');
                loadProfileDetails();
            } else {
                toast.error(`Erro ao atualizar: ${response.data.error}`);
            }
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message || 'Erro desconhecido';
            toast.error(`Erro ao atualizar: ${errorMsg}`);
            console.error('Refresh error:', error);
        } finally {
            setRefreshing(false);
        }
    };

    const formatNumber = (num) => {
        if (!num || num === 0) return '0';
        if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
        if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
        return num.toString();
    };

    const calcAvgEngagement = () => {
        if (!all_posts_stats || all_posts_stats.length === 0) return 'Sem dados';
        const total = all_posts_stats.reduce(
            (a, b) => a + parseFloat(b.engagement_rate || 0), 0
        );
        return (total / all_posts_stats.length).toFixed(2) + '%';
    };

    const calcDaysSinceLastPost = () => {
        if (!last_post || !last_post.posted_at) return 'N/A';
        const diff = new Date() - new Date(last_post.posted_at);
        return Math.floor(diff / (1000 * 60 * 60 * 24)) + ' dias';
    };

    const getBusinessInfo = () => {
        const { business_email, business_phone, category, business_address } = profile;
        if (!business_email && !business_phone && !category && !business_address) return null;
        
        return (
            <div className="business-info-card" style={{
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
                borderRadius: '12px',
                padding: '20px',
                marginBottom: '20px'
            }}>
                <h4 style={{ marginBottom: '15px', color: 'var(--accent-purple)' }}>
                    📋 Informações Comerciais
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
                    {category && (
                        <p style={{ fontSize: '13px' }}>
                            <strong style={{ color: 'var(--text-secondary)' }}>Categoria:</strong>{' '}
                            <span style={{ color: 'var(--text-primary)' }}>{category}</span>
                        </p>
                    )}
                    {business_email && (
                        <p style={{ fontSize: '13px' }}>
                            <strong style={{ color: 'var(--text-secondary)' }}>Email:</strong>{' '}
                            <a href={`mailto:${business_email}`} style={{ color: 'var(--accent-cyan)' }}>{business_email}</a>
                        </p>
                    )}
                    {business_phone && (
                        <p style={{ fontSize: '13px' }}>
                            <strong style={{ color: 'var(--text-secondary)' }}>Telefone:</strong>{' '}
                            <span style={{ color: 'var(--text-primary)' }}>{business_phone}</span>
                        </p>
                    )}
                    {business_address && (
                        <p style={{ fontSize: '13px' }}>
                            <strong style={{ color: 'var(--text-secondary)' }}>Endereço:</strong>{' '}
                            <span style={{ color: 'var(--text-primary)' }}>{business_address}</span>
                        </p>
                    )}
                </div>
            </div>
        );
    };

    if (loading) {
        return (
            <div className="loading-container">
                <div className="spinner"></div>
                <p>Carregando detalhes do perfil...</p>
            </div>
        );
    }

    if (!data) {
        return (
            <div className="empty-state">
                <h3>Perfil não encontrado</h3>
                <Link to="/profiles" className="btn btn-primary">Voltar</Link>
            </div>
        );
    }

    const {
        profile, metrics_history, last_post, avg_time_between_posts,
        time_between_posts, top_posts, all_posts_stats, top_hashtags, post_types
    } = data;

    return (
          <div className="profile-detail">
       <div className="page-header">
    <div className="header-left">
        <Link to="/profiles" className="btn btn-ghost">
            <FiArrowLeft /> Voltar
        </Link>
        <h1>Detalhes do Perfil</h1>
    </div>
    <div style={{ display: 'flex', gap: '10px' }}>
        
         <a  href={`https://www.instagram.com/${data?.profile?.username}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary"
        >
            <FiInstagram /> Ver no Instagram
        </a>
        <button
            className="btn btn-primary"
            onClick={handleRefresh}
            disabled={refreshing}
        >
            <FiRefreshCw className={refreshing ? 'spinning' : ''} />
            {refreshing ? 'Atualizando...' : 'Atualizar Dados'}
        </button>
    </div>
</div>

            {/* Profile Header */}
            <div className="profile-header-card">
                <div className="profile-header-info">
                    <div className="profile-avatar-large">
                        {profile.profile_pic_url ? (
                            <>
                                <img
                                    src={profile.profile_pic_url}
                                    alt={profile.username}
                                    onError={(e) => {
                                        e.target.style.display = 'none';
                                        const placeholder = e.target.nextElementSibling;
                                        if (placeholder) placeholder.style.display = 'flex';
                                    }}
                                    crossOrigin="anonymous"
                                />
                                <div className="avatar-placeholder large" style={{ display: 'none' }}>
                                    {profile.username?.charAt(0).toUpperCase()}
                                </div>
                            </>
                        ) : (
                            <div className="avatar-placeholder large">
                                {profile.username?.charAt(0).toUpperCase()}
                            </div>
                        )}
                    </div>
                    <div className="profile-header-text">
                        <h2>
                            @{profile.username}
                            {(profile.is_verified === 1 || profile.is_verified === '1') && (
                                <MdVerified className="verified-badge" />
                            )}
                        </h2>
                        <p className="full-name">{profile.full_name}</p>
                        {profile.nte && (
        <p style={{
            fontSize: '13px',
            color: 'var(--accent-purple)',
            fontWeight: '500',
            marginTop: '4px'
        }}>
            📍 {profile.nte}
        </p>
    )}
                        {profile.biography && (
                            <p className="biography">{profile.biography}</p>
                        )}
                        {profile.external_url && (
                            <a
                                href={profile.external_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="external-link"
                            >
                                <FiExternalLink /> {profile.external_url}
                            </a>
                        )}
                    </div>
                </div>
                <div className="profile-header-stats">
                    <div className="header-stat">
                        <FiUsers />
                        <strong>{formatNumber(profile.followers_count)}</strong>
                        <span>Seguidores</span>
                    </div>
                    <div className="header-stat">
                        <FiUserPlus />
                        <strong>{formatNumber(profile.following_count)}</strong>
                        <span>Seguindo</span>
                    </div>
                    <div className="header-stat">
                        <FiGrid />
                        <strong>{formatNumber(profile.posts_count)}</strong>
                        <span>Posts</span>
                    </div>
                </div>
            </div>

            {/* Business Info (se disponível) */}
            {getBusinessInfo()}

            {/* Quick Info */}
            <div className="quick-info-grid">
                <div className="quick-info-card">
                    <FiCalendar />
                    <div>
                        <h4>Último Post</h4>
                        <p>{last_post ? last_post.formatted_date : 'Sem dados'}</p>
                    </div>
                </div>
                <div className="quick-info-card">
                    <FiClock />
                    <div>
                        <h4>Tempo Médio entre Posts</h4>
                        <p>{avg_time_between_posts ? avg_time_between_posts.formatted : 'Sem dados'}</p>
                    </div>
                </div>
                <div className="quick-info-card">
                    <FiTrendingUp />
                    <div>
                        <h4>Engajamento Médio</h4>
                        <p>{calcAvgEngagement()}</p>
                    </div>
                </div>
                <div className="quick-info-card">
                    <FiHash />
                    <div>
                        <h4>Hashtags Únicas</h4>
                        <p>{top_hashtags?.length || 0}</p>
                    </div>
                </div>
            </div>

            {/* Tabs */}
            <div className="tabs">
                <button
                    className={`tab ${activeTab === 'overview' ? 'active' : ''}`}
                    onClick={() => setActiveTab('overview')}
                >
                    Crescimento
                </button>
                <button
                    className={`tab ${activeTab === 'posts' ? 'active' : ''}`}
                    onClick={() => setActiveTab('posts')}
                >
                    Publicações
                </button>
                <button
                    className={`tab ${activeTab === 'hashtags' ? 'active' : ''}`}
                    onClick={() => setActiveTab('hashtags')}
                >
                    Hashtags
                </button>
                <button
                    className={`tab ${activeTab === 'frequency' ? 'active' : ''}`}
                    onClick={() => setActiveTab('frequency')}
                >
                    Frequência
                </button>
            </div>

            {/* Tab Content */}
            <div className="tab-content">
                {/* ===== CRESCIMENTO ===== */}
                {activeTab === 'overview' && (
                    <div className="charts-grid">
                        <div className="chart-card full-width">
                            <h3>📈 Crescimento de Seguidores</h3>
                            {metrics_history?.length > 0 ? (
                                <ResponsiveContainer width="100%" height={350}>
                                    <AreaChart data={metrics_history}>
                                        <defs>
                                            <linearGradient id="colorFollowers" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.3} />
                                                <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                                        <XAxis dataKey="date" stroke="#888" fontSize={12} />
                                        <YAxis stroke="#888" fontSize={12} />
                                        <Tooltip 
                                            contentStyle={{ 
                                                backgroundColor: '#1e1e2e', 
                                                border: '1px solid #333', 
                                                borderRadius: '8px' 
                                            }} 
                                        />
                                        <Legend />
                                        <Area 
                                            type="monotone" 
                                            dataKey="followers_count" 
                                            stroke="#8B5CF6" 
                                            fill="url(#colorFollowers)" 
                                            name="Seguidores" 
                                            strokeWidth={2} 
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            ) : (
                                <p className="no-data">
                                    Dados de crescimento serão exibidos após múltiplas atualizações
                                </p>
                            )}
                        </div>

                        <div className="chart-card">
                            <h3>📊 Evolução de Métricas</h3>
                            {metrics_history?.length > 0 ? (
                                <ResponsiveContainer width="100%" height={300}>
                                    <LineChart data={metrics_history}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                                        <XAxis dataKey="date" stroke="#888" fontSize={11} />
                                        <YAxis stroke="#888" fontSize={11} />
                                        <Tooltip 
                                            contentStyle={{ 
                                                backgroundColor: '#1e1e2e', 
                                                border: '1px solid #333', 
                                                borderRadius: '8px' 
                                            }} 
                                        />
                                        <Legend />
                                        <Line 
                                            type="monotone" 
                                            dataKey="following_count" 
                                            stroke="#06B6D4" 
                                            name="Seguindo" 
                                            strokeWidth={2} 
                                        />
                                        <Line 
                                            type="monotone" 
                                            dataKey="posts_count" 
                                            stroke="#10B981" 
                                            name="Posts" 
                                            strokeWidth={2} 
                                        />
                                    </LineChart>
                                </ResponsiveContainer>
                            ) : (
                                <p className="no-data">Sem dados suficientes</p>
                            )}
                        </div>

                        <div className="chart-card">
                            <h3>📸 Tipos de Publicação</h3>
                            {post_types?.length > 0 ? (
                                <ResponsiveContainer width="100%" height={300}>
                                    <PieChart>
                                        <Pie
                                            data={post_types.map(pt => ({
                                                name: pt.post_type === 'image' ? 'Imagem' :
                                                    pt.post_type === 'video' ? 'Vídeo' :
                                                        pt.post_type === 'sidecar' ? 'Carrossel' :
                                                            pt.post_type,
                                                value: parseInt(pt.count)
                                            }))}
                                            cx="50%"
                                            cy="50%"
                                            outerRadius={100}
                                            label
                                            dataKey="value"
                                        >
                                            {post_types.map((entry, index) => (
                                                <Cell 
                                                    key={`cell-${index}`} 
                                                    fill={COLORS[index % COLORS.length]} 
                                                />
                                            ))}
                                        </Pie>
                                        <Tooltip />
                                        <Legend />
                                    </PieChart>
                                </ResponsiveContainer>
                            ) : (
                                <p className="no-data">Sem dados de tipos de post</p>
                            )}
                        </div>
                    </div>
                )}

                {/* ===== PUBLICAÇÕES ===== */}
                {activeTab === 'posts' && (
                    <div>
                        <div className="chart-card full-width" style={{ marginBottom: '20px' }}>
                            <h3>💜 Engajamento por Post</h3>
                            {all_posts_stats?.length > 0 ? (
                                <ResponsiveContainer width="100%" height={300}>
                                    <BarChart data={all_posts_stats}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                                        <XAxis dataKey="date" stroke="#888" fontSize={11} />
                                        <YAxis stroke="#888" fontSize={11} />
                                        <Tooltip 
                                            contentStyle={{ 
                                                backgroundColor: '#1e1e2e', 
                                                border: '1px solid #333', 
                                                borderRadius: '8px' 
                                            }} 
                                        />
                                        <Legend />
                                        <Bar 
                                            dataKey="likes_count" 
                                            fill="#EF4444" 
                                            name="Curtidas" 
                                        />
                                        <Bar 
                                            dataKey="comments_count" 
                                            fill="#3B82F6" 
                                            name="Comentários" 
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : (
                                <p className="no-data">Sem dados de posts</p>
                            )}
                        </div>



                        <div className="section">
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '15px' }}>
        <h3 style={{ margin: 0 }}>🔥 Publicações Mais Relevantes</h3>
        <select
            onChange={(e) => setMonthFilter(e.target.value)}
            value={monthFilter}
            style={{
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
                borderRadius: '8px',
                padding: '8px 12px',
                color: 'var(--text-primary)',
                fontSize: '14px',
                cursor: 'pointer'
            }}
        >
            <option value="">Todos os meses</option>
            {[...new Set(top_posts?.map(p => p.posted_at?.substring(0, 7)))].filter(Boolean).sort((a,b) => b.localeCompare(a)).map(month => (
                <option key={month} value={month}>
                    {new Date(month + '-01').toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
                </option>
            ))}
        </select>
    </div>
    <div className="top-posts-grid">
                                {top_posts?.length > 0 ? (
    top_posts
        .filter(post => !monthFilter || post.posted_at?.startsWith(monthFilter))
        .map((post, index) => (
                                        <div key={post.id || index} className="post-card">
                                            {post.image_url ? (
                                                <div className="post-image">
                                                    <img
                                                        src={post.image_url}
                                                        alt="Post"
                                                        onError={(e) => {
                                                            e.target.parentElement.style.display = 'none';
                                                        }}
                                                        crossOrigin="anonymous"
                                                    />
                                                    <div className="post-rank">#{index + 1}</div>
                                                </div>
                                            ) : (
                                                <div className="post-image" style={{ 
                                                    background: 'var(--bg-primary)',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center'
                                                }}>
                                                    <FiImage size={40} color="var(--text-muted)" />
                                                    <div className="post-rank">#{index + 1}</div>
                                                </div>
                                            )}
                                            <div className="post-info">
                                                <div className="post-stats-row">
                                                    <span>
                                                        <FiHeart /> {formatNumber(post.likes_count)}
                                                    </span>
                                                    <span>
                                                        <FiMessageCircle /> {formatNumber(post.comments_count)}
                                                    </span>
                                                </div>
                                                <p className="post-caption">
                                                    {post.caption?.substring(0, 100)}
                                                    {post.caption?.length > 100 ? '...' : ''}
                                                </p>
                                                <div className="post-meta">
                                                    <span className="engagement-badge">
                                                        {post.engagement_rate}% eng.
                                                    </span>
                                                    <span className="post-date">{post.formatted_date}</span>
                                                </div>
                                                {post.post_url && (
                                                    <a
                                                        href={post.post_url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="post-link"
                                                    >
                                                        <FiExternalLink /> Ver no Instagram
                                                    </a>
                                                )}
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <p className="no-data">Nenhum post encontrado</p>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* ===== HASHTAGS ===== */}
                {activeTab === 'hashtags' && (
                    <div className="charts-grid">
                        <div className="chart-card full-width">
                            <h3># Hashtags Mais Usadas</h3>
                            {top_hashtags?.length > 0 ? (
                                <ResponsiveContainer width="100%" height={400}>
                                    <BarChart data={top_hashtags.slice(0, 15)} layout="vertical">
                                        <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                                        <XAxis type="number" stroke="#888" />
                                        <YAxis
                                            dataKey="hashtag"
                                            type="category"
                                            stroke="#888"
                                            fontSize={12}
                                            width={120}
                                            tickFormatter={(value) => `#${value}`}
                                        />
                                        <Tooltip
                                            contentStyle={{ 
                                                backgroundColor: '#1e1e2e', 
                                                border: '1px solid #333', 
                                                borderRadius: '8px' 
                                            }}
                                            formatter={(value) => [`${value} vezes`, 'Uso']}
                                        />
                                        <Bar 
                                            dataKey="usage_count" 
                                            fill="#8B5CF6" 
                                            name="Uso" 
                                            radius={[0, 4, 4, 0]} 
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : (
                                <p className="no-data">Nenhuma hashtag encontrada</p>
                            )}
                        </div>

                        <div className="chart-card full-width">
                            <h3>☁️ Nuvem de Hashtags</h3>
                            <div className="hashtags-cloud">
                                {top_hashtags?.length > 0 ? (
                                    top_hashtags.map((tag, index) => (
                                        <span
                                            key={tag.hashtag || index}
                                            className="hashtag-tag"
                                            style={{
                                                fontSize: `${Math.max(12, Math.min(24, 12 + tag.usage_count * 2))}px`,
                                                opacity: Math.max(0.6, 1 - index * 0.03)
                                            }}
                                        >
                                            #{tag.hashtag}
                                            <span className="hashtag-count">{tag.usage_count}</span>
                                        </span>
                                    ))
                                ) : (
                                    <p className="no-data">Nenhuma hashtag encontrada</p>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* ===== FREQUÊNCIA ===== */}
                {activeTab === 'frequency' && (
                    <div>
                        <div className="chart-card full-width" style={{ marginBottom: '20px' }}>
                            <h3>⏰ Intervalo entre Publicações</h3>
                            {time_between_posts?.length > 0 ? (
                                <ResponsiveContainer width="100%" height={300}>
                                    <BarChart data={time_between_posts.slice(0, 15)}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                                        <XAxis dataKey="formatted" stroke="#888" fontSize={10} />
                                        <YAxis 
                                            stroke="#888" 
                                            label={{ 
                                                value: 'Horas', 
                                                angle: -90, 
                                                position: 'insideLeft', 
                                                fill: '#888' 
                                            }} 
                                        />
                                        <Tooltip
                                            contentStyle={{ 
                                                backgroundColor: '#1e1e2e', 
                                                border: '1px solid #333', 
                                                borderRadius: '8px' 
                                            }}
                                            formatter={(value) => [`${value} horas`, 'Intervalo']}
                                        />
                                        <Bar 
                                            dataKey="hours" 
                                            fill="#06B6D4" 
                                            name="Horas" 
                                            radius={[4, 4, 0, 0]} 
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : (
                                <p className="no-data">Sem dados suficientes de frequência</p>
                            )}
                        </div>

                        <div className="frequency-summary">
                            <div className="frequency-card">
                                <h4>Média de Postagem</h4>
                                <p className="frequency-value">
                                    {avg_time_between_posts?.formatted || 'N/A'}
                                </p>
                            </div>
                            <div className="frequency-card">
                                <h4>Último Post</h4>
                                <p className="frequency-value">
                                    {last_post?.formatted_date || 'N/A'}
                                </p>
                            </div>
                            <div className="frequency-card">
                                <h4>Dias sem postar</h4>
                                <p className="frequency-value">
                                    {calcDaysSinceLastPost()}
                                </p>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ProfileDetail;