import React from 'react';
import { NavLink } from 'react-router-dom';
import {
    FiHome, FiUsers, FiUserPlus, FiInstagram,
    FiMenu, FiX
} from 'react-icons/fi';

const Sidebar = ({ isOpen, toggle }) => {
    return (
        <>
            <button className="sidebar-toggle" onClick={toggle}>
                {isOpen ? <FiX /> : <FiMenu />}
            </button>
            <aside className={`sidebar ${isOpen ? 'open' : 'closed'}`}>
                <div className="sidebar-header">
                    <FiInstagram className="sidebar-logo-icon" />
                    {isOpen && <h2 style={{ fontSize: '30px' }}>ANE Hub</h2>}
                </div>
                <nav className="sidebar-nav">
                    <NavLink
                        to="/"
                        end
                        className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}
                    >
                        <FiHome />
                        {isOpen && <span>Dashboard</span>}
                    </NavLink>
                    <NavLink
                        to="/profiles"
                        className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}
                    >
                        <FiUsers />
                        {isOpen && <span>Perfis</span>}
                    </NavLink>
                    <NavLink
                        to="/add-profile"
                        className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}
                    >
                        <FiUserPlus />
                        {isOpen && <span>Adicionar Perfil</span>}
                    </NavLink>
                </nav>
                {isOpen && (
                    <div className="sidebar-footer">
                        <p>ANE Hub v1.0</p>
                    </div>
                )}
            </aside>
        </>
    );
};

export default Sidebar;