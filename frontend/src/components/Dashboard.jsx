import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
    FiArrowLeft, FiRefreshCw, FiCalendar, FiClock,
    FiUsers, FiUserPlus, FiGrid, FiHeart, FiMessageCircle,
    FiHash, FiTrendingUp, FiExternalLink, FiMail, FiPhone, FiMapPin,
    FiImage, FiUserCheck
} from 'react-icons/fi';
import { getDashboard, fetchInstagramData } from '../services/api';
import { toast } from 'react-toastify';
import ProfileCard from './ProfileCard';

const Dashboard = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(null);

    useEffect(() => {
        loadDashboard();
    }, []);

    const loadDashboard = async () => {
        try {
            setLoading(true);
            const response = await getDashboard();
            console.log('Resposta dashboard:', response.data);
            if (response.data.success) {
                setData(response.data.data);
            }
        } catch (error) {
            toast.error('Erro ao carregar dashboard');
            console.error('Erro dashboard:', error.response?.data || error.message || error);
        } finally {
            setLoading(false);
        }
    };

    const handleRefreshProfile = async (profile) => {
        try {
            setRefreshing(profile.id);
            const response = await fetchInstagramData(profile.username, profile.id);
            if (response.data.success) {
                toast.success(`Dados de @${profile.username} atualizados!`);
                loadDashboard();
            }
        } catch (error) {
            toast.error(`Erro ao atualizar @${profile.username}`);
        } finally {
            setRefreshing(null);
        }
    };

    const formatNumber = (num) => {
        if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
        if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
        return num?.toString() || '0';
    };

    if (loading) {
        return (
            <div className="loading-container">
                <div className="spinner"></div>
                <p>Carregando dashboard...</p>
            </div>
        );
    }

    return (
        <div className="dashboard">
            <div className="page-header">
                <h1>Dashboard</h1>
                <button className="btn btn-primary" onClick={loadDashboard}>
                    <FiRefreshCw /> Atualizar
                </button>
            </div>

            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon purple"><FiUsers /></div>
                    <div className="stat-info">
                        <h3>{data?.stats?.total_profiles || 0}</h3>
                        <p>Perfis Monitorados</p>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon blue"><FiUserCheck /></div>
                    <div className="stat-info">
                        <h3>{formatNumber(data?.stats?.total_followers || 0)}</h3>
                        <p>Total de Seguidores</p>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon green"><FiImage /></div>
                    <div className="stat-info">
                        <h3>{formatNumber(data?.stats?.total_posts || 0)}</h3>
                        <p>Posts Monitorados</p>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon orange"><FiTrendingUp /></div>
                    <div className="stat-info">
                        <h3>{data?.stats?.avg_engagement || 0}%</h3>
                        <p>Engajamento Médio</p>
                    </div>
                </div>
            </div>

            <div className="section">
                <div className="section-header">
                    <h2>🔥 Perfis Mais Engajados</h2>
                    <Link to="/profiles" className="btn btn-secondary">Ver todos</Link>
                </div>
                <div className="profiles-grid">
                    {data?.latest_profiles?.length > 0 ? (
                        data.latest_profiles.map((profile, index) => (
    <div key={profile.id} style={{ position: 'relative' }}>
        <div style={{
            position: 'absolute',
            top: '10px',
            left: '10px',
            zIndex: 10,
            width: '28px',
            height: '28px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 'bold',
            fontSize: '13px',
            background: index === 0 ? '#FFD700' : index === 1 ? '#C0C0C0' : index === 2 ? '#CD7F32' : 'var(--bg-secondary)',
            color: index < 3 ? '#000' : 'var(--text-primary)',
            border: '2px solid var(--border-color)'
        }}>
            {index + 1}
        </div>
        <ProfileCard
            profile={profile}
            onRefresh={() => handleRefreshProfile(profile)}
            refreshing={refreshing === profile.id}
        />
    </div>
))
                    ) : (
                        <div className="empty-state">
                            <FiUsers size={48} />
                            <h3>Nenhum perfil adicionado</h3>
                            <p>Comece adicionando um perfil do Instagram</p>
                            <Link to="/add-profile" className="btn btn-primary">
                                Adicionar Perfil
                            </Link>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Dashboard;