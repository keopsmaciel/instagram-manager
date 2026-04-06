import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiInstagram, FiSearch, FiCheck } from 'react-icons/fi';
import { addProfile, fetchInstagramData } from '../services/api';
import { toast } from 'react-toastify';



const AddProfile = () => {
    const [username, setUsername] = useState('');
    const [loading, setLoading] = useState(false);
    const [step, setStep] = useState(1);
    const [fetchedData, setFetchedData] = useState(null);
    // Adicionar após const [fetchedData, setFetchedData] = useState(null);
const [extractOptions, setExtractOptions] = useState({
    extractComments: false,
    extractFollowers: false
});

    const navigate = useNavigate();

    const [nte, setNte] = useState('');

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

    const handleFetchData = async (e) => {
        e.preventDefault();
        
        if (!username.trim()) {
            toast.warning('Digite um nome de usuário');
            return;
        }


        
        const cleanUsername = username.trim().replace('@', '');

        try {
            setLoading(true);
            setStep(2);

            const addUpdateResponse = await addProfile({ username: cleanUsername, nte });
            console.log('Resposta do addProfile:', addUpdateResponse.data);
            
            if (!addUpdateResponse.data.success) {
                throw new Error(addUpdateResponse.data.error || 'Erro ao adicionar/atualizar perfil básico.');
            }

            const profileId = addUpdateResponse.data.profile_id;
            
            toast.info('Buscando dados do Instagram via Apify... Isso pode levar alguns segundos.');
            
            const fetchResponse = await fetchInstagramData(cleanUsername, profileId,{
               extract_comments: extractOptions.extractComments,
    extract_followers: extractOptions.extractFollowers
});
            console.log('Resposta fetchInstagram:', fetchResponse.data);
            if (fetchResponse.data.success) {
                setFetchedData(fetchResponse.data.data);
                setStep(3);
                toast.success('Perfil adicionado/atualizado e dados importados com sucesso!');
            } else {
                throw new Error(fetchResponse.data.error || 'Erro ao buscar dados do Instagram.');
            }
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message || 'Erro desconhecido';
            toast.error(`Erro: ${errorMsg}`);
            setStep(1);
        } finally {
            setLoading(false);
        }
    };

    const formatNumber = (num) => {
        if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
        if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
        return num?.toString() || '0';
    };

    const resetForm = () => {
        setStep(1);
        setUsername('');
        setFetchedData(null);
    };

    return (
        <div className="add-profile-page">
            <div className="page-header">
                <h1>Adicionar Perfil</h1>
            </div>

            <div className="add-profile-container">
                <div className="steps-indicator">
                    <div className={`step ${step >= 1 ? 'active' : ''}`}>
                        <div className="step-number">1</div>
                        <span>Username</span>
                    </div>
                    <div className="step-line"></div>
                    <div className={`step ${step >= 2 ? 'active' : ''}`}>
                        <div className="step-number">2</div>
                        <span>Buscando</span>
                    </div>
                    <div className="step-line"></div>
                    <div className={`step ${step >= 3 ? 'active' : ''}`}>
                        <div className="step-number">3</div>
                        <span>Concluído</span>
                    </div>
                </div>

                {step === 1 && (
                    <form onSubmit={handleFetchData} className="username-form">
                        <div className="input-group-large">
                            <FiInstagram className="input-icon" />
                            <input
                                type="text"
                                placeholder="Digite o @ do perfil (ex: instagram)"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                autoFocus
                            />
                        </div>

<div className="input-group-large" style={{ marginTop: '15px' }}>
            <select
                value={nte}
                onChange={(e) => setNte(e.target.value)}
                style={{
                    width: '100%',
                    padding: '12px 16px',
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '12px',
                    color: nte ? 'var(--text-primary)' : 'var(--text-muted)',
                    fontSize: '15px',
                    cursor: 'pointer'
                }}
            >
                <option value="">Selecione o NTE (opcional)</option>
                {nteList.map(n => (
                    <option key={n} value={n}>{n}</option>
                ))}
            </select>
        </div>

        <button
            type="submit"
            className="btn btn-primary btn-large"
            disabled={loading}
        >
            <FiSearch /> Buscar e Adicionar
        </button>
        <p className="help-text">
            O sistema buscará automaticamente todos os dados do perfil pela API do Apify.
        </p>
    </form>
)}



                {step === 2 && (
                    <div className="loading-step">
                        <div className="spinner large"></div>
                        <h3>Buscando dados de @{username.replace('@', '')}...</h3>
                        <p>Conectando com a API do Apify para obter informações do perfil.</p>
                        <p className="help-text">Isso pode levar de 30 segundos a 2 minutos.</p>
                    </div>
                )}

                {step === 3 && fetchedData && (
                    <div className="success-step">
                        <div className="success-icon">
                            <FiCheck />
                        </div>
                        <h3>Perfil adicionado com sucesso!</h3>
                        
                        <div className="fetched-data-summary">
                            <div className="summary-item">
                                <strong>@{fetchedData.username}</strong>
                                <span>{fetchedData.full_name}</span>
                            </div>
                            <div className="summary-stats">
                                <div className="summary-stat">
                                    <strong>{formatNumber(fetchedData.followers)}</strong>
                                    <span>Seguidores</span>
                                </div>
                                <div className="summary-stat">
                                    <strong>{formatNumber(fetchedData.following)}</strong>
                                    <span>Seguindo</span>
                                </div>
                                <div className="summary-stat">
                                    <strong>{formatNumber(fetchedData.posts)}</strong>
                                    <span>Posts</span>
                                </div>
                                <div className="summary-stat">
                                    <strong>{fetchedData.posts_imported}</strong>
                                    <span>Importados</span>
                                </div>
                            </div>
                        </div>

                        <div className="success-actions">
                            <button
                                className="btn btn-primary"
                                onClick={() => navigate('/profiles')}
                            >
                                Ver Todos os Perfis
                            </button>
                            <button className="btn btn-secondary" onClick={resetForm}>
                                Adicionar Outro
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};



export default AddProfile;