import React, { useState, useEffect } from 'react';
import { FiSearch, FiRefreshCw } from 'react-icons/fi';
import { getProfiles, deleteProfile, fetchInstagramData } from '../services/api';
import { toast } from 'react-toastify';
import ProfileCard from './ProfileCard';

const nteList = [
    'NTE 01 - IRECÊ - TERRITÓRIO DE IDENTIDADE: IRECÊ',
'NTE 02 - BOM JESUS DA LAPA - TERRIT. IDENTIDADE: VELHO CHICO',
'NTE 03 - SEABRA - TERRIT. IDENTIDADE: CHAPADA DIAMANTINA',
'NTE 04 - SERRINHA - TERRIT. IDENTIDADE: SISAL',
'NTE 05 - ITABUNA - TERRIT. IDENTIDADE: LITORAL SUL',
'NTE 06 - VALENÇA - TERRIT. IDENTIDADE: BAIXO SUL',
'NTE 07 - TEIXEIRA DE FREITAS - TERRIT. IDENTIDADE: EXTREMO SUL',
'NTE 08 - ITAPETINGA - TERRIT. IDENTIDADE: MÉDIO SUDOESTE DA BAHIA',
'NTE 09 - AMARGOSA - TERRIT. IDENTIDADE: VALE DO JIQUIRIÇÁ',
'NTE 10 - JUAZEIRO - TERRIT. IDENTIDADE: SERTÃO DO SÃO FRANCISCO',
'NTE 11 - BARREIRAS - TERRIT. IDENTIDADE: BACIA DO RIO GRANDE',
'NTE 12 - Macaúbas - TERRIT. IDENTIDADE: BACIA DO PARAMIRIM',
'NTE 13 - CAETITÉ - TERRIT. IDENTIDADE: SERTÃO PRODUTIVO',
'NTE 14 - ITABERABA - TERRIT. IDENTIDADE: PIEMONTE DO PARAGUAÇU',
'NTE 15 - IPIRÁ - TERRIT. IDENTIDADE: BACIA DO JACUÍPE',
'NTE 16 - JACOBINA - TERRIT. IDENTIDADE: PIEMONTE DE DIAMANTINA',
'NTE 17 - RIBEIRA DO POMBAL - TERRIT. IDENTIDADE: SEMIÁRIDO NORDESTE II',
'NTE 18 - ALAGOINHAS - TERRIT. IDENTIDADE: LITORAL NORTE E AGRESTE BAIANO',
'NTE 19 - FEIRA DE SANTANA - TERRIT. IDENTIDADE: PORTAL DO SERTÃO',
'NTE 20 - VITÓRIA DA CONQUISTA - TERRIT. IDENTIDADE:SUDOESTE BAIANO',
'NTE 21 - STO. ANT. JESUS - TERRIT. IDENTIDADE: RECÔNCAVO',
'NTE 22 - JEQUIÉ - TERRIT. IDENTIDADE: MÉDIO RIO DE CONTAS',
'NTE 23 - STA. MARIA DA VITÓRIA - TERRIT. IDENTIDADE: BACIA DO RIO CORRENTE',
'NTE 24 - PAULO AFONSO - TERRIT. IDENTIDADE: ITAPARICA',
'NTE 25 - SR. DO BONFIM - TERRIT. IDENTIDADE: PIEMONTE NORTE ITAPICURU',
'NTE 26 - SALVADOR - TERRIT. IDENTIDADE: REG. METROPOLITANA SALVADOR',
'NTE 27 - EUNÁPOLIS - TERRIT. IDENTIDADE: COSTA DO DESCOBRIMENTO',
];

const Profiles = () => {
    const [profiles, setProfiles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [nteFilter, setNteFilter] = useState('');
    const [refreshing, setRefreshing] = useState(null);
    const [pagination, setPagination] = useState({ page: 1, pages: 1 });

    useEffect(() => {
        loadProfiles();
    }, []);

    const loadProfiles = async (searchTerm = '', nte = '', page = 1) => {
        try {
            setLoading(true);
            const response = await getProfiles({ search: searchTerm, nte, page, limit: 20 });
            if (response.data.success) {
                setProfiles(response.data.data);
                setPagination(response.data.pagination);
            }
        } catch (error) {
            toast.error('Erro ao carregar perfis');
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        loadProfiles(search, nteFilter);
    };

    const handleNteChange = (e) => {
        setNteFilter(e.target.value);
        loadProfiles(search, e.target.value);
    };

    const handleDelete = async (profile) => {
        if (!window.confirm(`Tem certeza que deseja excluir @${profile.username}?`)) return;
        try {
            const response = await deleteProfile(profile.id);
            if (response.data.success) {
                toast.success(`@${profile.username} excluído com sucesso`);
                loadProfiles(search, nteFilter);
            }
        } catch (error) {
            toast.error('Erro ao excluir perfil');
        }
    };

    const handleRefresh = async (profile) => {
        try {
            setRefreshing(profile.id);
            const response = await fetchInstagramData(profile.username, profile.id);
            if (response.data.success) {
                toast.success(`@${profile.username} atualizado!`);
                loadProfiles(search, nteFilter);
            }
        } catch (error) {
            toast.error(`Erro ao atualizar @${profile.username}`);
        } finally {
            setRefreshing(null);
        }
    };

    return (
        <div className="profiles-page">
            <div className="page-header">
                <h1>Todos os Perfis</h1>
                <button className="btn btn-primary" onClick={() => loadProfiles(search, nteFilter)}>
                    <FiRefreshCw /> Atualizar Lista
                </button>
            </div>

            <form className="search-bar" onSubmit={handleSearch}>
                <FiSearch />
                <input
                    type="text"
                    placeholder="Buscar perfil por username ou nome..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
                <button type="submit" className="btn btn-primary">Buscar</button>
            </form>

            <div style={{ marginBottom: '20px' }}>
                <select
                    value={nteFilter}
                    onChange={handleNteChange}
                    style={{
                        width: '100%',
                        padding: '12px 16px',
                        background: 'var(--bg-secondary)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '12px',
                        color: nteFilter ? 'var(--text-primary)' : 'var(--text-muted)',
                        fontSize: '15px',
                        cursor: 'pointer'
                    }}
                >
                    <option value="">Todos os NTEs</option>
                    {nteList.map(n => (
                        <option key={n} value={n}>{n}</option>
                    ))}
                </select>
            </div>

            {loading ? (
                <div className="loading-container">
                    <div className="spinner"></div>
                    <p>Carregando perfis...</p>
                </div>
            ) : profiles.length > 0 ? (
                <>
                    <div className="profiles-grid">
                        {profiles.map(profile => (
                            <ProfileCard
                                key={profile.id}
                                profile={profile}
                                onRefresh={() => handleRefresh(profile)}
                                onDelete={() => handleDelete(profile)}
                                refreshing={refreshing === profile.id}
                            />
                        ))}
                    </div>
                    {pagination.pages > 1 && (
                        <div className="pagination">
                            {Array.from({ length: pagination.pages }, (_, i) => i + 1).map(page => (
                                <button
                                    key={page}
                                    className={`pagination-btn ${pagination.page === page ? 'active' : ''}`}
                                    onClick={() => loadProfiles(search, nteFilter, page)}
                                >
                                    {page}
                                </button>
                            ))}
                        </div>
                    )}
                </>
            ) : (
                <div className="empty-state">
                    <h3>Nenhum perfil encontrado</h3>
                    <p>Tente uma busca diferente ou adicione um novo perfil</p>
                </div>
            )}
        </div>
    );
};

export default Profiles;