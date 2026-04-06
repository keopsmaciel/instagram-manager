import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import Profiles from './components/Profiles';
import ProfileDetail from './components/ProfileDetail';
import AddProfile from './components/AddProfile';

function App() {
    const [sidebarOpen, setSidebarOpen] = useState(true);

    return (
        <Router>
            <div className="app">
                <Sidebar isOpen={sidebarOpen} toggle={() => setSidebarOpen(!sidebarOpen)} />
                <main className={`main-content ${sidebarOpen ? '' : 'sidebar-closed'}`}>
                    <Routes>
                        <Route path="/" element={<Dashboard />} />
                        <Route path="/profiles" element={<Profiles />} />
                        <Route path="/profile/:id" element={<ProfileDetail />} />
                        <Route path="/add-profile" element={<AddProfile />} />
                    </Routes>
                </main>
                <ToastContainer
                    position="bottom-right"
                    autoClose={4000}
                    hideProgressBar={false}
                    newestOnTop
                    closeOnClick
                    rtl={false}
                    pauseOnFocusLoss
                    draggable
                    pauseOnHover
                    theme="dark"
                />
            </div>
        </Router>
    );
}

export default App;